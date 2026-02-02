const express = require('express');
const router = express.Router();
const pool = require('../db');

// ...existing code...

// GET /api/works/:id - Get single work with author info
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get work with author from multiple sources
    const workQuery = `
      SELECT 
        w.*,
        -- Try to get author from work_person junction table
        (
          SELECT STRING_AGG(
            COALESCE(p.full_name, p.name, CONCAT(p.first_name, ' ', p.last_name)), 
            ', '
          )
          FROM __work_person wp
          JOIN __person p ON wp.person_id = p.id
          WHERE wp.work_id = w.id 
            AND (wp.role ILIKE '%author%' OR wp.role ILIKE '%autor%' OR wp.role_type ILIKE '%author%' OR wp.role_type ILIKE '%autor%')
        ) as author_from_junction,
        -- Also get all persons for this work
        (
          SELECT STRING_AGG(
            COALESCE(p.full_name, p.name, CONCAT(p.first_name, ' ', p.last_name)), 
            ', '
          )
          FROM __work_person wp
          JOIN __person p ON wp.person_id = p.id
          WHERE wp.work_id = w.id
        ) as all_persons
      FROM __work w
      WHERE w.id = $1
    `;
    
    const result = await pool.query(workQuery, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Lucrarea nu a fost găsită.' });
    }
    
    const work = result.rows[0];
    
    // Determine the best author value
    work.computed_author = work.author || work.author_name || work.author_from_junction || work.all_persons || null;
    
    res.json({ success: true, data: work });
  } catch (error) {
    console.error('Error fetching work:', error);
    res.status(500).json({ success: false, message: 'Eroare la încărcarea lucrării.', error: error.message });
  }
});

// GET /api/works - List all works with author info
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 24, 
      search, 
      genre,
      author
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    // Build query with author from junction table
    let query = `
      SELECT 
        w.id,
        w.title,
        w.name_ro,
        w.name_en,
        w.name_original,
        w.author,
        w.author_name,
        w.genre,
        w.type,
        w.category,
        w.original_language,
        w.publication_year,
        w.publication_place,
        w.place_of_publication,
        w.image_url,
        w.composer,
        w.librettist,
        -- Get author from junction table if not in direct field
        (
          SELECT STRING_AGG(
            COALESCE(p.full_name, p.name, CONCAT(p.first_name, ' ', p.last_name)), 
            ', '
          )
          FROM __work_person wp
          JOIN __person p ON wp.person_id = p.id
          WHERE wp.work_id = w.id 
            AND (wp.role ILIKE '%author%' OR wp.role ILIKE '%autor%' OR wp.role_type ILIKE '%author%')
        ) as author_from_junction,
        -- Count related productions
        (SELECT COUNT(*) FROM __production pr WHERE pr.work_id = w.id) as productions_count
      FROM __work w
    `;

    const whereConditions = [];
    const queryParams = [];
    let paramIndex = 1;

    // Search filter - include author search
    if (search) {
      whereConditions.push(`(
        w.title ILIKE $${paramIndex} OR 
        w.name_ro ILIKE $${paramIndex} OR 
        w.name_original ILIKE $${paramIndex} OR
        w.author ILIKE $${paramIndex} OR
        w.author_name ILIKE $${paramIndex} OR
        EXISTS (
          SELECT 1 FROM __work_person wp2 
          JOIN __person p2 ON wp2.person_id = p2.id 
          WHERE wp2.work_id = w.id 
          AND (p2.full_name ILIKE $${paramIndex} OR p2.name ILIKE $${paramIndex} OR p2.last_name ILIKE $${paramIndex})
        )
      )`);
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    // Genre filter
    if (genre) {
      whereConditions.push(`w.genre ILIKE $${paramIndex}`);
      queryParams.push(`%${genre}%`);
      paramIndex++;
    }

    // Author filter
    if (author) {
      whereConditions.push(`(
        w.author ILIKE $${paramIndex} OR 
        w.author_name ILIKE $${paramIndex} OR
        EXISTS (
          SELECT 1 FROM __work_person wp3 
          JOIN __person p3 ON wp3.person_id = p3.id 
          WHERE wp3.work_id = w.id 
          AND (p3.full_name ILIKE $${paramIndex} OR p3.name ILIKE $${paramIndex} OR p3.last_name ILIKE $${paramIndex})
        )
      )`);
      queryParams.push(`%${author}%`);
      paramIndex++;
    }

    if (whereConditions.length > 0) {
      query += ` WHERE ${whereConditions.join(' AND ')}`;
    }

    // Add ordering and pagination
    query += ` ORDER BY w.name_ro ASC NULLS LAST, w.title ASC NULLS LAST`;
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(parseInt(limit), offset);

    // Execute main query
    const result = await pool.query(query, queryParams);

    // Count total
    let countQuery = `SELECT COUNT(*) as total FROM __work w`;
    if (whereConditions.length > 0) {
      countQuery += ` WHERE ${whereConditions.join(' AND ')}`;
    }
    const countResult = await pool.query(countQuery, queryParams.slice(0, -2));
    const total = parseInt(countResult.rows[0]?.total || 0);

    // Process results - compute best author value
    const works = result.rows.map(row => ({
      ...row,
      // Use the best available author value
      author: row.author || row.author_name || row.author_from_junction || null,
      work_author: row.author || row.author_name || row.author_from_junction || null
    }));

    res.json({
      success: true,
      data: works,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit))
    });
  } catch (error) {
    console.error('Error fetching works:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Eroare la încărcarea lucrărilor.',
      error: error.message 
    });
  }
});

// GET /api/works/:id/persons - Get all persons associated with a work
router.get('/:id/persons', async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT 
        p.id,
        p.id as person_id,
        p.first_name,
        p.last_name,
        p.full_name,
        p.name,
        p.image_url,
        p.profession,
        p.dates,
        wp.role,
        wp.role_type,
        wp.function,
        wp.character_name,
        wp.notes as role_notes
      FROM __work_person wp
      JOIN __person p ON wp.person_id = p.id
      WHERE wp.work_id = $1
      ORDER BY 
        CASE 
          WHEN wp.role ILIKE '%author%' OR wp.role ILIKE '%autor%' THEN 1
          WHEN wp.role ILIKE '%compos%' OR wp.role ILIKE '%compozitor%' THEN 2
          WHEN wp.role ILIKE '%libret%' THEN 3
          ELSE 10
        END,
        p.last_name, p.first_name
    `;
    
    const result = await pool.query(query, [id]);
    
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Error fetching work persons:', error);
    res.status(500).json({ success: false, message: 'Eroare la încărcarea persoanelor asociate.', error: error.message });
  }
});

// ...existing code...

module.exports = router;