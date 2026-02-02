const express = require('express');
const router = express.Router();
const pool = require('../db');

// ...existing code...

// GET /api/persons/:id/productions - Get all productions associated with a person
router.get('/:id/productions', async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT 
        p.id,
        p.id as production_id,
        p.title,
        p.title_ro,
        p.name_ro,
        p.name_original,
        p.premiere_year,
        p.premiere_date,
        p.genre,
        p.image_url,
        p.poster_url,
        i.name as institution_name,
        i.city as institution_city,
        pp.role,
        pp.role_type,
        pp.function,
        pp.character_name,
        pp.notes as role_notes,
        pp.billing_order,
        pp.is_lead
      FROM __production_person pp
      JOIN __production p ON pp.production_id = p.id
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE pp.person_id = $1
      ORDER BY p.premiere_year DESC NULLS LAST, p.title_ro ASC
    `;
    
    const result = await pool.query(query, [id]);
    
    // If no results from junction table, try alternative sources
    if (result.rows.length === 0) {
      // Try to find productions where this person is mentioned in text fields
      const altQuery = `
        SELECT 
          p.id,
          p.id as production_id,
          p.title,
          p.title_ro,
          p.name_ro,
          p.premiere_year,
          p.image_url,
          i.name as institution_name,
          'mentioned' as role_type
        FROM __production p
        LEFT JOIN __institution i ON p.institution_id = i.id
        LEFT JOIN __person per ON per.id = $1
        WHERE 
          p.director ILIKE '%' || COALESCE(per.last_name, '') || '%'
          OR p.cast ILIKE '%' || COALESCE(per.last_name, '') || '%'
          OR p.production_cast ILIKE '%' || COALESCE(per.last_name, '') || '%'
        ORDER BY p.premiere_year DESC NULLS LAST
        LIMIT 50
      `;
      const altResult = await pool.query(altQuery, [id]);
      return res.json({ success: true, data: altResult.rows });
    }
    
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Error fetching person productions:', error);
    res.status(500).json({ success: false, message: 'Eroare la încărcarea spectacolelor asociate.', error: error.message });
  }
});

// GET /api/persons/:id - Get single person with all details
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT 
        p.*,
        -- Count productions from junction table
        (SELECT COUNT(*) FROM __production_person pp WHERE pp.person_id = p.id) as productions_count
      FROM __person p
      WHERE p.id = $1
    `;
    
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Persoana nu a fost găsită.' });
    }
    
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('Error fetching person:', error);
    res.status(500).json({ success: false, message: 'Eroare la încărcarea persoanei.', error: error.message });
  }
});

// ...existing code...

module.exports = router;