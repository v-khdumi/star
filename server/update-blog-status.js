const pool = require('./config/database');

async function updateBlogStatus() {
  try {
    console.log('🔍 Checking existing blog posts...');
    
    // First, check what blog posts exist
    const existingPosts = await pool.query(`
      SELECT id, title, status, author_id, created_at 
      FROM blog_posts 
      ORDER BY created_at DESC
    `);
    
    console.log('📋 Existing blog posts:');
    existingPosts.rows.forEach(post => {
      console.log(`  - ID: ${post.id}, Title: "${post.title}", Status: ${post.status}, Author: ${post.author_id}`);
    });
    
    if (existingPosts.rows.length === 0) {
      console.log('❌ No blog posts found!');
      return;
    }
    
    // Update all draft posts to published
    const result = await pool.query(`
      UPDATE blog_posts 
      SET status = 'published', 
          published_at = CURRENT_TIMESTAMP 
      WHERE status = 'draft'
      RETURNING id, title, status, published_at
    `);
    
    if (result.rows.length > 0) {
      console.log('✅ Updated blog posts to published:');
      result.rows.forEach(post => {
        console.log(`  - "${post.title}" (ID: ${post.id}) - Published at: ${post.published_at}`);
      });
    } else {
      console.log('ℹ️ No draft posts found to update');
    }
    
  } catch (error) {
    console.error('❌ Error updating blog status:', error);
  } finally {
    process.exit(0);
  }
}

updateBlogStatus();
