const express = require('express');
const pool = require('../config/database');

const router = express.Router();

// Get all published blog posts with pagination
router.get('/posts', async (req, res) => {
  try {
    const { page = 1, limit = 10, category, tag, search } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = "bp.status = 'published'";
    const params = [];
    let paramCount = 0;
    
    if (category) {
      paramCount++;
      whereClause += ` AND bc.slug = $${paramCount}`;
      params.push(category);
    }
    
    if (tag) {
      paramCount++;
      whereClause += ` AND $${paramCount} = ANY(bp.tags)`;
      params.push(tag);
    }
    
    if (search) {
      paramCount++;
      whereClause += ` AND (bp.title ILIKE $${paramCount} OR bp.excerpt ILIKE $${paramCount})`;
      params.push(`%${search}%`);
    }
    
    // Add pagination params
    params.push(limit, offset);
      const result = await pool.query(`      SELECT bp.id, bp.title, bp.slug, bp.excerpt, bp.featured_image,
             bp.published_at, bp.view_count, bp.tags, bp.is_featured,
             bc.name as category_name, bc.slug as category_slug, bc.color as category_color,
             u.first_name || ' ' || u.last_name as author_name
      FROM blog_posts bp
      LEFT JOIN blog_categories bc ON bp.category_id = bc.id
      LEFT JOIN __users u ON bp.author_id = u.id
      WHERE ${whereClause}
      ORDER BY bp.is_featured DESC, bp.published_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `, params);
      // Get total count
    const countResult = await pool.query(`      SELECT COUNT(*) as total
      FROM blog_posts bp
      LEFT JOIN blog_categories bc ON bp.category_id = bc.id
      LEFT JOIN __users u ON bp.author_id = u.id
      WHERE ${whereClause}
    `, params.slice(0, paramCount));
    
    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].total),
        pages: Math.ceil(countResult.rows[0].total / limit)
      }
    });
  } catch (error) {
    console.error('❌ Error fetching blog posts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch blog posts'
    });
  }
});

// Get featured posts for homepage
router.get('/featured', async (req, res) => {
  try {
    const { limit = 3 } = req.query;
    
    const result = await pool.query(`
      SELECT bp.id, bp.title, bp.slug, bp.excerpt, bp.featured_image,
             bp.published_at, bp.view_count, bp.tags,
             bc.name as category_name, bc.slug as category_slug, bc.color as category_color,             u.first_name || ' ' || u.last_name as author_name
      FROM blog_posts bp
      LEFT JOIN blog_categories bc ON bp.category_id = bc.id
      LEFT JOIN __users u ON bp.author_id = u.id
      WHERE bp.status = 'published' AND bp.is_featured = true
      ORDER BY bp.published_at DESC
      LIMIT $1
    `, [limit]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Error fetching featured posts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch featured posts'
    });
  }
});

// Get single blog post by slug
router.get('/posts/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    
    const result = await pool.query(`      SELECT bp.*, 
             bc.name as category_name, bc.slug as category_slug, bc.color as category_color,
             u.first_name || ' ' || u.last_name as author_name,
             u.email as author_email
      FROM blog_posts bp
      LEFT JOIN blog_categories bc ON bp.category_id = bc.id
      LEFT JOIN __users u ON bp.author_id = u.id
      WHERE bp.slug = $1 AND bp.status = 'published'
    `, [slug]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Blog post not found'
      });
    }
    
    // Increment view count
    await pool.query('UPDATE blog_posts SET view_count = view_count + 1 WHERE id = $1', [result.rows[0].id]);
      // Get gallery images for the blog post
    const galleryResult = await pool.query(`
      SELECT bpi.image_id as id, bpi.title, bpi.description, bpi."rank",
             df.filename_download, df.title as file_title, df.type, df.filesize
      FROM blog_post_images bpi
      LEFT JOIN directus_files df ON bpi.image_id = df.id::text
      WHERE bpi.blog_post_id = $1
      ORDER BY bpi."rank" ASC
    `, [result.rows[0].id]);
    
    // Get related posts (same category, excluding current post)
    const relatedResult = await pool.query(`
      SELECT bp.id, bp.title, bp.slug, bp.excerpt, bp.featured_image,
             bp.published_at, bc.name as category_name
      FROM blog_posts bp
      LEFT JOIN blog_categories bc ON bp.category_id = bc.id
      WHERE bp.category_id = $1 AND bp.id != $2 AND bp.status = 'published'
      ORDER BY bp.published_at DESC
      LIMIT 3
    `, [result.rows[0].category_id, result.rows[0].id]);
    
    const post = result.rows[0];
    post.view_count += 1; // Update local copy
    post.gallery_images = galleryResult.rows || []; // Add gallery images
    
    res.json({
      success: true,
      data: {
        post: post,
        related: relatedResult.rows
      }
    });
  } catch (error) {
    console.error('❌ Error fetching blog post:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch blog post'
    });
  }
});

// Get all categories with post counts
router.get('/categories', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT bc.id, bc.name, bc.slug, bc.description, bc.color,
             COUNT(bp.id) as post_count
      FROM blog_categories bc
      LEFT JOIN blog_posts bp ON bc.id = bp.category_id AND bp.status = 'published'
      GROUP BY bc.id, bc.name, bc.slug, bc.description, bc.color
      ORDER BY bc.name ASC
    `);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Error fetching blog categories:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch blog categories'
    });
  }
});

// Get posts by category
router.get('/categories/:slug/posts', async (req, res) => {
  try {
    const { slug } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;
    
    const result = await pool.query(`      SELECT bp.id, bp.title, bp.slug, bp.excerpt, bp.featured_image,
             bp.published_at, bp.view_count, bp.tags,
             bc.name as category_name, bc.color as category_color,
             u.first_name || ' ' || u.last_name as author_name
      FROM blog_posts bp
      INNER JOIN blog_categories bc ON bp.category_id = bc.id
      LEFT JOIN __users u ON bp.author_id = u.id
      WHERE bc.slug = $1 AND bp.status = 'published'
      ORDER BY bp.published_at DESC
      LIMIT $2 OFFSET $3
    `, [slug, limit, offset]);
    
    // Get total count
    const countResult = await pool.query(`
      SELECT COUNT(*) as total
      FROM blog_posts bp
      INNER JOIN blog_categories bc ON bp.category_id = bc.id
      WHERE bc.slug = $1 AND bp.status = 'published'
    `, [slug]);
    
    // Get category info
    const categoryResult = await pool.query(`
      SELECT name, description, color FROM blog_categories WHERE slug = $1
    `, [slug]);
    
    if (categoryResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Category not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows,
      category: categoryResult.rows[0],
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].total),
        pages: Math.ceil(countResult.rows[0].total / limit)
      }
    });
  } catch (error) {
    console.error('❌ Error fetching category posts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch category posts'
    });
  }
});

// Get all unique tags
router.get('/tags', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT DISTINCT unnest(tags) as tag, COUNT(*) as post_count
      FROM blog_posts 
      WHERE status = 'published' AND tags IS NOT NULL AND array_length(tags, 1) > 0
      GROUP BY tag
      ORDER BY post_count DESC, tag ASC
    `);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Error fetching blog tags:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch blog tags'
    });
  }
});

module.exports = router;
