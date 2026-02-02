const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Log all requests to this router for debugging
router.use((req, res, next) => {
  console.log(`🏛️ [Institutions] ${req.method} ${req.originalUrl}`);
  next();
});

// GET /api/institutions/test/:id - Simple test endpoint without COUNT
router.get('/test/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const numericId = parseInt(id, 10);
    
    console.log(`🏛️ TEST endpoint - fetching ID: ${numericId}`);
    
    const query = `SELECT id, name, city, county FROM __institution WHERE id = $1`;
    const result = await pool.query(query, [numericId]);
    
    if (result.rows.length === 0) {
      return res.json({ success: false, message: 'Not found', id: numericId });
    }
    
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('🏛️ TEST error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/institutions - List all institutions (OPTIMIZED)
router.get('/', async (req, res) => {
  const startTime = Date.now();
  try {
    const { 
      page = 1, 
      limit = 24, 
      search,
      type,
      city,
      county
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    // Simplified query without COUNT subquery for speed
    let query = `
      SELECT 
        i.id,
        i.name,
        i.name_en,
        i.name_ro,
        i.short_name,
        i.full_name,
        i.acronym,
        i.type,
        i.institution_type,
        i.category,
        i.city,
        i.county,
        i.country,
        i.address,
        i.telephone,
        i.phone,
        i.email,
        i.website,
        i.founded_year,
        i.founding_year,
        i.image_url,
        i.logo_url,
        i.capacity,
        i.number_of_seats
      FROM __institution i
    `;

    const whereConditions = [];
    const queryParams = [];
    let paramIndex = 1;

    // Search filter
    if (search) {
      whereConditions.push(`(
        i.name ILIKE $${paramIndex} OR 
        i.short_name ILIKE $${paramIndex} OR
        i.city ILIKE $${paramIndex}
      )`);
      queryParams.push(`%${search}%`);
      paramIndex++;
    }

    // Type filter
    if (type) {
      whereConditions.push(`(i.type ILIKE $${paramIndex} OR i.institution_type ILIKE $${paramIndex})`);
      queryParams.push(`%${type}%`);
      paramIndex++;
    }

    // City filter
    if (city) {
      whereConditions.push(`i.city ILIKE $${paramIndex}`);
      queryParams.push(`%${city}%`);
      paramIndex++;
    }

    // County filter
    if (county) {
      whereConditions.push(`i.county ILIKE $${paramIndex}`);
      queryParams.push(`%${county}%`);
      paramIndex++;
    }

    if (whereConditions.length > 0) {
      query += ` WHERE ${whereConditions.join(' AND ')}`;
    }

    // Add ordering and pagination
    query += ` ORDER BY i.name ASC NULLS LAST`;
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(parseInt(limit), offset);

    // Execute main query
    const result = await pool.query(query, queryParams);

    // Count total with simple query
    let countQuery = `SELECT COUNT(*) as total FROM __institution i`;
    if (whereConditions.length > 0) {
      countQuery += ` WHERE ${whereConditions.join(' AND ')}`;
    }
    const countResult = await pool.query(countQuery, queryParams.slice(0, -2));
    const total = parseInt(countResult.rows[0]?.total || 0);

    console.log(`🏛️ List query took ${Date.now() - startTime}ms, returned ${result.rows.length} institutions`);

    res.json({
      success: true,
      data: result.rows,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / parseInt(limit))
    });
  } catch (error) {
    console.error('Error fetching institutions:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Eroare la încărcarea instituțiilor.',
      error: error.message 
    });
  }
});

// GET /api/institutions/:id - Get single institution by ID (OPTIMIZED)
router.get('/:id', async (req, res) => {
  const startTime = Date.now();
  try {
    const { id } = req.params;
    
    // Validate ID - must be a positive integer
    const numericId = parseInt(id, 10);
    if (!id || isNaN(numericId) || numericId <= 0) {
      return res.status(400).json({ 
        success: false, 
        message: `ID invalid pentru instituție: "${id}"` 
      });
    }

    console.log(`🏛️ Fetching institution ID: ${numericId}`);
    
    // Simple query without subquery - faster
    const query = `
      SELECT *
      FROM __institution
      WHERE id = $1
    `;
    
    const result = await pool.query(query, [numericId]);
    
    if (result.rows.length === 0) {
      console.log(`🏛️ Institution NOT FOUND: ${numericId} (${Date.now() - startTime}ms)`);
      return res.status(404).json({ 
        success: false, 
        message: `Instituția cu ID ${numericId} nu a fost găsită.` 
      });
    }
    
    // Get productions count separately (faster than subquery)
    const countQuery = `SELECT COUNT(*)::int as count FROM __production WHERE institution_id = $1`;
    const countResult = await pool.query(countQuery, [numericId]);
    
    const institution = {
      ...result.rows[0],
      productions_count: countResult.rows[0]?.count || 0
    };

    console.log(`🏛️ Found: "${institution.name}" (${Date.now() - startTime}ms)`);
    
    res.json({ success: true, data: institution });
  } catch (error) {
    console.error(`🏛️ ERROR:`, error.message);
    res.status(500).json({ 
      success: false, 
      message: 'Eroare la încărcarea instituției.',
      error: error.message
    });
  }
});

// GET /api/institutions/:id/productions - Get productions by institution (OPTIMIZED)
router.get('/:id/productions', async (req, res) => {
  const startTime = Date.now();
  try {
    const { id } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    const numericId = parseInt(id, 10);
    if (!id || isNaN(numericId) || numericId <= 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'ID invalid pentru instituție.' 
      });
    }

    // Simplified query - no JOINs for speed
    const query = `
      SELECT 
        id,
        title,
        title_ro,
        name_ro,
        name_original,
        premiere_year,
        premiere_date,
        genre,
        production_type,
        image_url,
        poster_url,
        director
      FROM __production
      WHERE institution_id = $1
      ORDER BY premiere_year DESC NULLS LAST, title_ro ASC NULLS LAST
      LIMIT $2 OFFSET $3
    `;
    
    const result = await pool.query(query, [numericId, parseInt(limit), offset]);
    
    // Simple count
    const countResult = await pool.query(
      `SELECT COUNT(*)::int as total FROM __production WHERE institution_id = $1`, 
      [numericId]
    );
    const total = countResult.rows[0]?.total || 0;
    
    console.log(`🏛️ Productions for ${numericId}: ${result.rows.length} (${Date.now() - startTime}ms)`);
    
    res.json({ 
      success: true, 
      data: result.rows,
      total,
      page: parseInt(page),
      limit: parseInt(limit)
    });
  } catch (error) {
    console.error('Error fetching institution productions:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Eroare la încărcarea spectacolelor instituției.',
      error: error.message 
    });
  }
});

// GET /api/institutions/:id/persons - Get persons associated with institution (OPTIMIZED)
router.get('/:id/persons', async (req, res) => {
  const startTime = Date.now();
  try {
    const { id } = req.params;
    
    const numericId = parseInt(id, 10);
    if (!id || isNaN(numericId) || numericId <= 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'ID invalid pentru instituție.' 
      });
    }
    
    // Simple query - only essential fields
    const query = `
      SELECT 
        id,
        first_name,
        last_name,
        full_name,
        name,
        image_url,
        profession
      FROM __person
      WHERE institution_id = $1
      ORDER BY last_name, first_name
      LIMIT 50
    `;
    
    const result = await pool.query(query, [numericId]);
    
    console.log(`🏛️ Persons for ${numericId}: ${result.rows.length} (${Date.now() - startTime}ms)`);
    
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('Error fetching institution persons:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Eroare la încărcarea persoanelor asociate.',
      error: error.message 
    });
  }
});

module.exports = router;
