const express = require('express');
const pool = require('../config/database');

const router = express.Router();

// ============= PERFORMANCES & CALENDAR =============

// Get performances for a production
router.get('/productions/:id/performances', async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 50, page = 1 } = req.query;
    const offset = (page - 1) * limit;
    
    console.log(`🎭 Getting performances for production: ${id}`);
    
    const result = await pool.query(`
      SELECT 
        p.*,
        pt.name as type_name,
        h.name as hall_name,
        h.name_en as hall_name_en,
        i.name as institution_name
      FROM __performance p
      LEFT JOIN __performance_type pt ON p.type_id = pt.id
      LEFT JOIN __hall h ON p.performer_id = h.id
      LEFT JOIN __institution i ON h.institution_id = i.id
      WHERE p.production_id = $1
      ORDER BY p.id DESC
      LIMIT $2 OFFSET $3
    `, [id, limit, offset]);
    
    // Get total count
    const countResult = await pool.query(`
      SELECT COUNT(*) as total 
      FROM __performance 
      WHERE production_id = $1
    `, [id]);
    
   
    res.json({
      success: true,
      data: result.rows,
      pagination: {
        total: parseInt(countResult.rows[0].total),
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(countResult.rows[0].total / limit)
      }
    });
    
  } catch (error) {
    console.error('❌ Error fetching performances:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch performances'
    });
  }
});

// Get all performances with calendar view
router.get('/performances/calendar', async (req, res) => {
  try {
    const { month, year, institution_id } = req.query;
    
    console.log(`📅 Getting calendar performances for: ${year}-${month}`);
    
    let query = `
      SELECT 
        p.*,
        prod.title as production_title,
        prod.title_en as production_title_en,
        i.name as institution_name,
        h.name as hall_name
      FROM __performance p
      LEFT JOIN __production prod ON p.production_id = prod.id
      LEFT JOIN __hall h ON p.performer_id = h.id
      LEFT JOIN __institution i ON h.institution_id = i.id
      WHERE 1=1
    `;
      const params = [];
    let paramIndex = 1;
    
    if (year) {
      // 🔧 FIX: Use production's year columns instead of casting date strings
      query += ` AND (prod.premiere_year = $${paramIndex} OR prod.year = $${paramIndex})`;
      params.push(parseInt(year));
      paramIndex++;
    }
    
    if (month) {
      // 🔧 FIX: Use production's premiere_month column instead of casting date strings
      query += ` AND prod.premiere_month = $${paramIndex}`;
      params.push(parseInt(month));
      paramIndex++;
    }
    
    if (institution_id) {
      query += ` AND i.id = $${paramIndex}`;
      params.push(institution_id);
      paramIndex++;
    }
    
    query += ` ORDER BY p.code ASC`;
    
    const result = await pool.query(query, params);


    res.json({
      success: true,
      data: result.rows
    });
    
  } catch (error) {
    console.error('❌ Error fetching calendar performances:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch calendar performances'
    });
  }
});

// ============= PERSON VARIANTS & SEARCH =============

// Get person variants for improved search
router.get('/persons/:id/variants', async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log(`👤 Getting variants for person: ${id}`);
    
    const result = await pool.query(`
      SELECT 
        pv.*,
        p.first_name as main_first_name,
        p.last_name as main_last_name      FROM __person_variant pv
      LEFT JOIN __person p ON pv.person_id = p.id
      WHERE pv.person_id = $1
      ORDER BY pv."rank" ASC
    `, [id]);
    
    console.log(`✅ Found ${result.rows.length} variants for person ${id}`);
    
    res.json({
      success: true,
      data: result.rows
    });
    
  } catch (error) {
    console.error('❌ Error fetching person variants:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch person variants'
    });
  }
});

// Enhanced person search with variants
router.get('/search/persons', async (req, res) => {
  try {
    const { q, limit = 20 } = req.query;
    
    if (!q || q.trim().length < 2) {
      return res.json({
        success: true,
        data: []
      });
    }
    
    console.log(`🔍 Enhanced person search for: "${q}"`);
    
    const searchTerm = `%${q.trim()}%`;
    
    const result = await pool.query(`
      SELECT DISTINCT
        p.id,
        p.first_name,
        p.last_name,
        p.qualifier,
        p.image_url,
        'main' as match_type
      FROM __person p
      WHERE 
        p.first_name ILIKE $1 
        OR p.last_name ILIKE $1
        OR CONCAT(p.first_name, ' ', p.last_name) ILIKE $1
        OR CONCAT(p.last_name, ' ', p.first_name) ILIKE $1
      
      UNION
      
      SELECT DISTINCT
        p.id,
        p.first_name,
        p.last_name,
        p.qualifier,
        p.image_url,
        'variant' as match_type
      FROM __person p
      INNER JOIN __person_variant pv ON p.id = pv.person_id
      WHERE 
        pv.first_name ILIKE $1
        OR pv.last_name ILIKE $1
        OR CONCAT(pv.first_name, ' ', pv.last_name) ILIKE $1
        OR CONCAT(pv.last_name, ' ', pv.first_name) ILIKE $1
      
      ORDER BY match_type, last_name, first_name
      LIMIT $2
    `, [searchTerm, limit]);
    
    console.log(`✅ Enhanced search found ${result.rows.length} persons`);
    
    res.json({
      success: true,
      data: result.rows
    });
    
  } catch (error) {
    console.error('❌ Error in enhanced person search:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search persons'
    });
  }
});

// ============= HALLS & VENUES =============

// Get halls for an institution
router.get('/institutions/:id/halls', async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log(`🏛️ Getting halls for institution: ${id}`);
    
    const result = await pool.query(`
      SELECT 
        h.*,
        i.name as institution_name
      FROM __hall h
      LEFT JOIN __institution i ON h.institution_id = i.id
      WHERE h.institution_id = $1
      ORDER BY h.name ASC
    `, [id]);
    
    
    res.json({
      success: true,
      data: result.rows
    });
    
  } catch (error) {
    console.error('❌ Error fetching halls:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch halls'
    });
  }
});

// Get all halls
router.get('/halls', async (req, res) => {
  try {
    console.log('🏛️ Getting all halls');
    
    const result = await pool.query(`
      SELECT 
        h.*,
        i.name as institution_name,
        i.city as institution_city
      FROM __hall h
      LEFT JOIN __institution i ON h.institution_id = i.id
      ORDER BY i.name ASC, h.name ASC
    `);
    
    console.log(`✅ Found ${result.rows.length} total halls`);
    
    res.json({
      success: true,
      data: result.rows
    });
    
  } catch (error) {
    console.error('❌ Error fetching all halls:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch halls'
    });
  }
});

// ============= EXTENDED GALLERIES =============

// Get production images (in addition to existing gallery)
router.get('/productions/:id/additional-images', async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log(`🖼️ Getting additional images for production: ${id}`);
    
    // NOTA: PostgreSQL 10 interpretează "rank" ca funcție, folosim subquery
    const result = await pool.query(`
      SELECT 
        pi_sub.*,
        f.filename_download,
        f.type as mime_type,
        f.filesize
      FROM (SELECT id, production_id, image_id, title, description, COALESCE("rank", 0) as image_rank FROM __production_image) pi_sub
      LEFT JOIN directus_files f ON pi_sub.image_id = f.id
      WHERE pi_sub.production_id = $1
      ORDER BY pi_sub.image_rank DESC, pi_sub.id ASC
    `, [id]);
    
    console.log(`✅ Found ${result.rows.length} additional images for production ${id}`);
    
    res.json({
      success: true,
      data: result.rows
    });
    
  } catch (error) {
    console.error('❌ Error fetching additional production images:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch additional images'
    });
  }
});

// Get institution images (in addition to existing gallery)
router.get('/institutions/:id/additional-images', async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log(`🖼️ Getting additional images for institution: ${id}`);
    
    // NOTA: PostgreSQL 10 interpretează "rank" ca funcție, folosim subquery
    const result = await pool.query(`
      SELECT 
        ii_sub.*,
        f.filename_download,
        f.type as mime_type,
        f.filesize
      FROM (SELECT id, institution_id, image_id, title, description, COALESCE("rank", 0) as image_rank FROM __institution_image) ii_sub
      LEFT JOIN directus_files f ON ii_sub.image_id = f.id
      WHERE ii_sub.institution_id = $1
      ORDER BY ii_sub.image_rank DESC, ii_sub.id ASC
    `, [id]);
    
    console.log(`✅ Found ${result.rows.length} additional images for institution ${id}`);
    
    res.json({
      success: true,
      data: result.rows
    });
    
  } catch (error) {
    console.error('❌ Error fetching additional institution images:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch additional images'
    });
  }
});

// ============= PERSON & PERFORMANCE RELATIONSHIPS =============

// Get person's performance history
router.get('/persons/:id/performance-history', async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 100, page = 1 } = req.query;
    const offset = (page - 1) * limit;
    
    console.log(`👤 Getting performance history for person: ${id}`);    const result = await pool.query(`
      SELECT 
        perf.id,
        perf.production_id,
        perf.performer_id,
        perf.type_id,
        perf.rank,
        prod.title as production_title,
        prod.premiere_date,
        prod.institution_id,
        i.name as institution_name,
        sp.play_date as performance_date,
        sp.play_year,
        sp.play_month,
        pt.name as performance_type_name,
        pt.name as type_name
      FROM __performance perf
      LEFT JOIN __production prod ON perf.production_id = prod.id
      LEFT JOIN __institution i ON prod.institution_id = i.id
      LEFT JOIN __performance_type pt ON perf.type_id = pt.id      LEFT JOIN __stage_play sp ON sp.production_id = prod.id
      WHERE perf.performer_id = $1
      ORDER BY 
        COALESCE(
          CASE WHEN sp.play_date ~ '^\\d{4}-\\d{2}-\\d{2}$' THEN sp.play_date::date ELSE NULL END,
          CASE WHEN prod.premiere_date ~ '^\\d{4}-\\d{2}-\\d{2}$' THEN prod.premiere_date::date ELSE NULL END,
          prod.premiere_year::text,
          prod.year::text
        ) DESC NULLS LAST,
        perf.rank ASC,
        perf.id DESC
      LIMIT $2 OFFSET $3
    `, [id, limit, offset]);
    
    // Get total count
    const countResult = await pool.query(`
      SELECT COUNT(*) as total 
      FROM __performance 
      WHERE performer_id = $1
    `, [id]);
    
    console.log(`✅ Found ${result.rows.length} performances for person ${id}`);
    
    res.json({
      success: true,
      data: result.rows,
      pagination: {
        total: parseInt(countResult.rows[0].total),
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(countResult.rows[0].total / limit)
      }
    });
    
  } catch (error) {
    console.error('❌ Error fetching person performance history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch performance history'
    });
  }
});

// Get work performance history
router.get('/works/:id/performance-history', async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 100, page = 1 } = req.query;
    const offset = (page - 1) * limit;
    
    console.log(`📚 Getting performance history for work: ${id}`);
    
    const result = await pool.query(`
      SELECT 
        wp.*,
        p.first_name as performer_first_name,
        p.last_name as performer_last_name,
        pv.first_name as variant_first_name,
        pv.last_name as variant_last_name,
        pt.name as performance_type_name
      FROM __work_performance wp
      LEFT JOIN __person p ON wp.performer_id = p.id      LEFT JOIN __person_variant pv ON wp.variant_id = pv.id
      LEFT JOIN __performance_type pt ON wp.type_id = pt.id
      WHERE wp.work_id = $1
      ORDER BY wp."rank" ASC, wp.id DESC
      LIMIT $2 OFFSET $3
    `, [id, limit, offset]);
    
    // Get total count
    const countResult = await pool.query(`
      SELECT COUNT(*) as total 
      FROM __work_performance 
      WHERE work_id = $1
    `, [id]);
    
    console.log(`✅ Found ${result.rows.length} work performances for work ${id}`);
    
    res.json({
      success: true,
      data: result.rows,
      pagination: {
        total: parseInt(countResult.rows[0].total),
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(countResult.rows[0].total / limit)
      }
    });
    
  } catch (error) {
    console.error('❌ Error fetching work performance history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch work performance history'
    });
  }
});

// ============= STATISTICS & INSIGHTS =============

// Get performance statistics for dashboard
router.get('/statistics/performances', async (req, res) => {
  try {
    console.log('📊 Getting performance statistics');
    
    const result = await pool.query(`
      SELECT 
        COUNT(*) as total_performances,
        COUNT(DISTINCT production_id) as unique_productions,
        COUNT(DISTINCT performer_id) as unique_performers,
        COUNT(DISTINCT type_id) as performance_types
      FROM __performance
    `);
    
    // Get recent performances
    const recentResult = await pool.query(`
      SELECT 
        perf.*,
        prod.title as production_title,
        i.name as institution_name
      FROM __performance perf
      LEFT JOIN __production prod ON perf.production_id = prod.id
      LEFT JOIN __institution i ON prod.institution_id = i.id
      ORDER BY perf.id DESC
      LIMIT 10
    `);
    
    console.log('✅ Performance statistics retrieved');
    
    res.json({
      success: true,
      statistics: result.rows[0],
      recent_performances: recentResult.rows
    });
    
  } catch (error) {
    console.error('❌ Error fetching performance statistics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch performance statistics'
    });
  }
});

// ============= BIBLIOTECA DIGITALA REFERENCES =============

// Get references from database for a production
router.get('/productions/:id/references', async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { id } = req.params;
    
    console.log(`📚 Getting references for production: ${id}`);
    
    // Get references from __production_reference table
    const result = await client.query(
      'SELECT id, link FROM __production_reference WHERE production_id = $1 ORDER BY id',
      [id]
    );
    
    console.log(`✅ Found ${result.rows.length} references in database`);
    
    res.json({
      success: true,
      data: result.rows
    });
    
  } catch (error) {
    console.error('❌ Error in references endpoint:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch references'
    });
  } finally {
    client.release();
  }
});

module.exports = router;
