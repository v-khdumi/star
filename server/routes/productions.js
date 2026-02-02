// filepath: c:\Users\aadmin\Downloads\APLICATIA-VECHE\STAR\frontend\server\routes\productions.js

const express = require('express');
const router = express.Router();
const pool = require('../db');

// GET /api/productions - List all productions with extended info
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 24, 
      search, 
      year, 
      genre, 
      institution
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
      // Build query with JOINs for related data
    let query = `
      SELECT 
        p.id,
        p.title,
        p.title_ro,
        p.title_en,
        p.name_ro,
        p.name_original,
        p.premiere_date,
        p.premiere_year,
        p.premiere_month,
        p.genre,
        p.production_type,
        p.image_url,
        p.poster_url,
        p.image,
        p.director,
        p.music_composer,
        p.venue,
        p.city,
        p.country,
        p.season,
        p.acts,
        p.duration,
        p.status,
        p.work_id,
        p.institution_id,
        i.name as institution_name,
        i.city as institution_city,
        w.name_ro as work_name_ro,
        w.name_original as work_name_original,
        w.title as work_title,
        w.author as work_author,
        w.author_name as work_author_name,
        w.composer as work_composer,
        w.librettist as work_librettist,
        -- Get author from work_person junction table if not in direct field
        (
          SELECT STRING_AGG(
            COALESCE(per.full_name, per.name, CONCAT(per.first_name, ' ', per.last_name)), 
            ', '
          )
          FROM __work_person wp
          JOIN __person per ON wp.person_id = per.id
          WHERE wp.work_id = w.id 
            AND (wp.role ILIKE '%author%' OR wp.role ILIKE '%autor%' OR wp.role_type ILIKE '%author%')
        ) as author_from_junction
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      LEFT JOIN __work w ON p.work_id = w.id
    `;

    const whereConditions = [];
    const queryParams = [];
    let paramIndex = 1;

    // Search filter
    if (search) {
      whereConditions.push(`(
        p.title ILIKE $${paramIndex} OR 
        p.title_ro ILIKE $${paramIndex} OR 
        p.name_ro ILIKE $${paramIndex} OR 
        p.director ILIKE $${paramIndex} OR
        i.name ILIKE $${paramIndex} OR
        w.name_ro ILIKE $${paramIndex} OR
        w.author ILIKE $${paramIndex}
      )`);
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    // Year filter
    if (year) {
      whereConditions.push(`p.premiere_year = $${paramIndex}`);
      queryParams.push(parseInt(year));
      paramIndex++;
    }

    // Genre filter
    if (genre) {
      whereConditions.push(`p.genre ILIKE $${paramIndex}`);
      queryParams.push(`%${genre}%`);
      paramIndex++;
    }

    // Institution filter
    if (institution) {
      whereConditions.push(`(p.institution_id = $${paramIndex} OR i.name ILIKE $${paramIndex + 1})`);
      queryParams.push(parseInt(institution) || 0, `%${institution}%`);
      paramIndex += 2;
    }

    if (whereConditions.length > 0) {
      query += ` WHERE ${whereConditions.join(' AND ')}`;
    }

    // Add ordering and pagination
    query += ` ORDER BY p.premiere_year DESC NULLS LAST, p.title_ro ASC NULLS LAST`;
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(parseInt(limit), offset);

    // Execute main query
    const result = await pool.query(query, queryParams);

    // Count total
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      LEFT JOIN __work w ON p.work_id = w.id
    `;
    if (whereConditions.length > 0) {
      countQuery += ` WHERE ${whereConditions.join(' AND ')}`;
    }
    const countResult = await pool.query(countQuery, queryParams.slice(0, -2));
    const total = parseInt(countResult.rows[0]?.total || 0);    // Process results to add computed fields
    const productions = result.rows.map(row => ({
      ...row,
      work_title: row.work_name_ro || row.work_name_original || row.work_title,
      // Get author from best available source
      work_author: row.work_author || row.work_author_name || row.author_from_junction || null,
      author: row.work_author || row.work_author_name || row.author_from_junction || null,
      author_name: row.work_author || row.work_author_name || row.author_from_junction || null,
      director_name: row.director || null,
      music: row.music_composer || row.work_composer,
      librettist: row.work_librettist
    }));

    res.json({
      success: true,
      data: productions,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit))
    });
  } catch (error) {
    console.error('Error fetching productions:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Eroare la încărcarea spectacolelor.',
      error: error.message 
    });
  }
});

module.exports = router;