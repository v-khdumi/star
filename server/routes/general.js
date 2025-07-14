const express = require('express');
const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const { authenticateToken, requireModerator } = require('../middleware/auth');
const { normalizeText } = require('../utils/textUtils');

const router = express.Router();

// TEMPORARY: Fix database column limits - REMOVE AFTER USE
router.get('/fix-db-columns', async (req, res) => {
  try {
    console.log('🔧 Starting database column fixes...');
    
    // Fix poster_url to TEXT for base64 images
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN poster_url TYPE TEXT;');
    console.log('✅ Fixed poster_url to TEXT');
    
    // Fix synopsis columns
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN synopsis TYPE TEXT;');
    console.log('✅ Fixed synopsis to TEXT');
    
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN synopsis_en TYPE TEXT;');
    console.log('✅ Fixed synopsis_en to TEXT');
    
    // Fix notes columns
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN program_notes TYPE TEXT;');
    console.log('✅ Fixed program_notes to TEXT');
    
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN internal_notes TYPE TEXT;');
    console.log('✅ Fixed internal_notes to TEXT');
    
    // Fix team/crew columns
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN team_members TYPE TEXT;');
    console.log('✅ Fixed team_members to TEXT');
    
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN crew TYPE TEXT;');
    console.log('✅ Fixed crew to TEXT');
    
    console.log('🎉 All database column fixes completed successfully!');
    
    res.json({ 
      success: true, 
      message: 'Database column limits fixed successfully! You can now save productions with long content.',
      fixedColumns: ['poster_url', 'synopsis', 'synopsis_en', 'program_notes', 'internal_notes', 'team_members', 'crew']
    });
  } catch (error) {
    console.error('❌ Error fixing database columns:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      message: 'Failed to fix database columns'
    });
  }
});

// Global cache for person images to prevent repetitive queries
const personImageCache = new Map();

// Productions API
router.get('/productions', async (req, res) => {
  try {    const { 
      page = 1, 
      limit = 1000, 
      search, 
      institution_id, 
      sort = 'id',
      order = 'desc' 
    } = req.query;

    const offset = (page - 1) * limit;
    let query = `
      SELECT p.*, i.name as institution_name, w.name_ro as work_title,
             pg.name as genre_name, pt.name as type_name
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      LEFT JOIN __work w ON p.work_id = w.id
      LEFT JOIN __production_genre pg ON p.genre_id = pg.id
      LEFT JOIN __production_type pt ON p.type_id = pt.id
      WHERE 1=1
    `;
    
    const params = [];
    let paramIndex = 1;

    // Add search filter with enhanced diacritics support
    if (search) {
      query += ` AND (
        p.title ILIKE $${paramIndex} 
        OR w.name_ro ILIKE $${paramIndex}
        OR normalize_text(p.title) ILIKE $${paramIndex + 1}
        OR normalize_text(w.name_ro) ILIKE $${paramIndex + 1}
      )`;
      params.push(`%${search}%`);
      params.push(`%${normalizeText(search)}%`);
      paramIndex += 2;
    }

    // Add institution filter for moderators
    if (institution_id) {
      query += ` AND p.institution_id = $${paramIndex}`;
      params.push(institution_id);
      paramIndex++;
    }    // Add sorting
    const validSorts = ['premiere_date', 'title', 'premiere_year', 'id'];
    const validOrders = ['asc', 'desc'];
    
    if (validSorts.includes(sort) && validOrders.includes(order)) {
      query += ` ORDER BY p.${sort} ${order.toUpperCase()}`;
    } else {
      query += ` ORDER BY p.id DESC`;
    }

    // Add pagination
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    // Get total count
    let countQuery = `
      SELECT COUNT(*) 
      FROM __production p
      LEFT JOIN __work w ON p.work_id = w.id
      WHERE 1=1
    `;
    
    const countParams = [];
    let countParamIndex = 1;

    if (search) {
      countQuery += ` AND (
        p.title ILIKE $${countParamIndex} 
        OR w.name_ro ILIKE $${countParamIndex}
        OR normalize_text(p.title) ILIKE $${countParamIndex + 1}
        OR normalize_text(w.name_ro) ILIKE $${countParamIndex + 1}
      )`;
      countParams.push(`%${search}%`);
      countParams.push(`%${normalizeText(search)}%`);
      countParamIndex += 2;
    }

    if (institution_id) {
      countQuery += ` AND p.institution_id = $${countParamIndex}`;
      countParams.push(institution_id);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }    });
  } catch (error) {
    console.error('Productions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create Production API
router.post('/productions', authenticateToken, async (req, res) => {
  try {
    // Map form fields to database columns
    const formData = req.body;
    
    console.log('🎭 Creating new production with data:', {
      title: formData.title,
      institution_id: formData.institution_id,
      production_type: formData.production_type,
      premiere_date: formData.premiere_date,
      keys: Object.keys(formData),
      user: req.user?.id
    });
    
    // Extract and map fields to new columns
    const mappedData = {
      title: formData.title || formData.title_ro,
      title_ro: formData.title_ro || formData.title,
      title_en: formData.title_en || '',
      name_original: formData.original_title || formData.name_original || '',
      category_id: formData.category_id || 1,
      genre_id: formData.genre_id,
      type_id: formData.type_id,
      premiere_date: formData.premiere_date,
      premiere_year: formData.premiere_year,
      premiere_month: formData.premiere_month,
      show_date: formData.show_date !== false,
      institution_id: formData.institution_id,
      work_id: formData.work_id,
      acts: formData.acts,
      hours: formData.hours,
      minutes: formData.minutes,
      notes: formData.program_notes || formData.notes || '',
      notes_en: formData.notes_en || '',
      description: formData.synopsis || formData.description || '',
      description_en: formData.synopsis_en || formData.description_en || '',
      director: formData.director || '',
      production_cast: JSON.stringify({
        cast: formData.cast || '',
        crew: formData.crew || '',
        team_members: formData.team_members || ''
      }),
      venue: formData.venue || formData.premiere_venue || '',
      end_date: formData.closing_date || formData.end_date,
      awards: formData.awards || '',
      budget: formData.budget,
      box_office: formData.box_office,
      wikipedia_url: formData.wikipedia_url || '',
      imdb_url: formData.imdb_url || '',
      cinemagia_url: formData.cinemagia_url || '',
      trailer_url: formData.trailer_url || '',
      official_site: formData.website || formData.official_site || '',
      image_url: formData.poster_url || formData.image_url || '',
      duration: formData.duration || '',
      country: formData.country || 'România',
      language_id: formData.language_id || 4,
      // New columns
      synopsis: formData.synopsis || '',
      synopsis_en: formData.synopsis_en || '',
      premiere_venue: formData.premiere_venue || '',
      premiere_hall: formData.premiere_hall || '',
      cast_members: formData.cast || '',
      crew: formData.crew || '',
      writer: formData.writer || '',
      language: formData.language || '',
      genre: formData.genre || '',
      age_restriction: formData.age_restriction || '',
      website: formData.website || '',
      facebook: formData.facebook || '',
      instagram: formData.instagram || '',
      youtube: formData.youtube || '',
      twitter: formData.twitter || '',
      production_type: formData.production_type || '',
      closing_date: formData.closing_date || '',
      program_notes: formData.program_notes || '',
      internal_notes: formData.internal_notes || '',
      team_members: formData.team_members || '',
      created_by: req.user?.id || null
    };    // Validate required fields
    console.log('🔍 Validating required fields:', {
      title: mappedData.title,
      institution_id: mappedData.institution_id,
      formData_institution_id: formData.institution_id,
      user_id: req.user?.id
    });

    if (!mappedData.title) {
      console.log('❌ Validation failed: Missing title');
      return res.status(400).json({
        success: false,
        error: 'Production title is required'
      });
    }

    if (!mappedData.institution_id) {
      console.log('❌ Validation failed: Missing institution_id');
      return res.status(400).json({
        success: false,
        error: 'Institution is required'
      });
    }

    console.log('✅ Validation passed');

    // Generate a unique reference for the production
    const refQuery = 'SELECT MAX(CAST(SUBSTRING(reference FROM 2) AS BIGINT)) as max_ref FROM __production WHERE reference ~ \'^T[0-9]+$\'';
    const refResult = await pool.query(refQuery);
    const maxRef = refResult.rows[0].max_ref || 0;
    const newReference = `T${String(maxRef + 1).padStart(12, '0')}`;    const query = `
      INSERT INTO __production (
        reference, title, title_ro, title_en, name_original, category_id, 
        genre_id, type_id, premiere_date, premiere_year, premiere_month, 
        show_date, institution_id, work_id, acts, hours, minutes, notes, 
        notes_en, description, description_en, director, production_cast, 
        venue, end_date, awards, budget, box_office, wikipedia_url, imdb_url, 
        cinemagia_url, trailer_url, official_site, image_url, duration, 
        country, language_id, synopsis, synopsis_en, premiere_venue, premiere_hall,
        cast_members, crew, writer, language, genre, age_restriction, website,
        facebook, instagram, youtube, twitter, production_type, closing_date,
        program_notes, internal_notes, team_members, created_by
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 
        $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, 
        $29, $30, $31, $32, $33, $34, $35, $36, $37, $38, $39, $40, $41,
        $42, $43, $44, $45, $46, $47, $48, $49, $50, $51, $52, $53, $54,
        $55, $56, $57, $58
      ) RETURNING *
    `;

    const values = [
      newReference, 
      mappedData.title, 
      mappedData.title_ro, 
      mappedData.title_en, 
      mappedData.name_original, 
      mappedData.category_id, 
      mappedData.genre_id, 
      mappedData.type_id, 
      mappedData.premiere_date, 
      mappedData.premiere_year, 
      mappedData.premiere_month, 
      mappedData.show_date, 
      mappedData.institution_id, 
      mappedData.work_id, 
      mappedData.acts, 
      mappedData.hours, 
      mappedData.minutes, 
      mappedData.notes, 
      mappedData.notes_en, 
      mappedData.description, 
      mappedData.description_en, 
      mappedData.director, 
      mappedData.production_cast, 
      mappedData.venue, 
      mappedData.end_date, 
      mappedData.awards, 
      mappedData.budget, 
      mappedData.box_office, 
      mappedData.wikipedia_url, 
      mappedData.imdb_url, 
      mappedData.cinemagia_url, 
      mappedData.trailer_url, 
      mappedData.official_site, 
      mappedData.image_url, 
      mappedData.duration, 
      mappedData.country, 
      mappedData.language_id,
      // New columns values
      mappedData.synopsis,
      mappedData.synopsis_en,
      mappedData.premiere_venue,
      mappedData.premiere_hall,
      mappedData.cast_members,
      mappedData.crew,
      mappedData.writer,
      mappedData.language,
      mappedData.genre,
      mappedData.age_restriction,
      mappedData.website,
      mappedData.facebook,
      mappedData.instagram,
      mappedData.youtube,
      mappedData.twitter,
      mappedData.production_type,
      mappedData.closing_date,
      mappedData.program_notes,
      mappedData.internal_notes,
      mappedData.team_members,
      mappedData.created_by    ];    console.log('🎭 Executing production insert with', values.length, 'parameters for', 58, 'columns');
    console.log('📝 Production data being inserted:', {
      reference: newReference,
      title: mappedData.title,
      institution_id: mappedData.institution_id,
      created_by: mappedData.created_by
    });

    const result = await pool.query(query, values);
    const newProduction = result.rows[0];

    console.log('✅ Production created successfully:', newProduction.title);

    res.status(201).json({
      success: true,
      data: newProduction,
      message: 'Production created successfully'
    });
  } catch (error) {
    console.error('❌ Error creating production:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to create production',
      details: error.message 
    });
  }
});

// Delete Production API
router.delete('/productions/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log('🗑️ Deleting production:', id);
    
    // Check if production exists
    const checkQuery = 'SELECT * FROM __production WHERE id = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Production not found'
      });
    }
    
    // Delete the production
    const deleteQuery = 'DELETE FROM __production WHERE id = $1 RETURNING *';
    const deleteResult = await pool.query(deleteQuery, [id]);
    
    console.log('✅ Production deleted successfully:', deleteResult.rows[0].title);
    
    res.json({
      success: true,
      message: 'Production deleted successfully',
      data: deleteResult.rows[0]
    });
    
  } catch (error) {
    console.error('❌ Error deleting production:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to delete production',
      details: error.message 
    });
  }
});

// Update Production API
router.put('/productions/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    console.log('📝 Updating production:', id, 'with data:', req.body);

    // Check if production exists
    const checkQuery = 'SELECT * FROM __production WHERE id = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Production not found'
      });
    }    // Transform the data like in createProduction
    const formData = req.body;
    const transformedData = {
      title: formData.title || formData.title_ro,
      title_ro: formData.title_ro || formData.title,
      title_en: formData.title_en || '',
      name_original: formData.original_title || formData.originalTitle || formData.name_original || '',
      premiere_date: formData.premiere_date || formData.premiereDate,
      end_date: formData.closing_date || formData.endDate || formData.end_date,
      hours: formData.hours || formData.durationHours,
      minutes: formData.minutes || formData.durationMinutes,
      duration: formData.duration,
      acts: formData.acts,
      institution_id: formData.institution_id,
      type_id: formData.type_id,
      genre_id: formData.genre_id,
      category_id: formData.category_id || 1,
      description: formData.synopsis || formData.description || '',
      description_en: formData.synopsis_en || formData.description_en || '',
      notes: formData.program_notes || formData.notes || '',
      notes_en: formData.notes_en || '',
      venue: formData.venue || formData.premiere_venue || '',
      country: formData.country || 'România',
      language_id: formData.language_id || 4,
      director: formData.director || '',
      production_cast: JSON.stringify({
        cast: formData.cast || '',
        crew: formData.crew || '',
        team_members: formData.team_members || ''
      }),
      image_url: formData.poster_url || formData.image_url || '',
      wikipedia_url: formData.wikipedia_url || '',
      imdb_url: formData.imdb_url || '',
      trailer_url: formData.trailer_url || '',
      official_site: formData.website || formData.official_site || '',
      awards: formData.awards || '',
      budget: formData.budget,
      box_office: formData.box_office
    };

    const query = `
      UPDATE __production SET
        title = $1, title_ro = $2, title_en = $3, name_original = $4, 
        premiere_date = $5, end_date = $6, hours = $7, minutes = $8, 
        duration = $9, acts = $10, institution_id = $11, type_id = $12, 
        genre_id = $13, category_id = $14, description = $15, description_en = $16, 
        notes = $17, notes_en = $18, venue = $19, country = $20, 
        language_id = $21, director = $22, production_cast = $23, image_url = $24, 
        wikipedia_url = $25, imdb_url = $26, trailer_url = $27, official_site = $28, 
        awards = $29, budget = $30, box_office = $31, last_edit_date = NOW()
      WHERE id = $32
      RETURNING *
    `;

    const values = [
      transformedData.title, transformedData.title_ro, transformedData.title_en, 
      transformedData.name_original, transformedData.premiere_date, transformedData.end_date, 
      transformedData.hours, transformedData.minutes, transformedData.duration, 
      transformedData.acts, transformedData.institution_id, transformedData.type_id, 
      transformedData.genre_id, transformedData.category_id, transformedData.description, 
      transformedData.description_en, transformedData.notes, transformedData.notes_en, 
      transformedData.venue, transformedData.country, transformedData.language_id, 
      transformedData.director, transformedData.production_cast, transformedData.image_url, 
      transformedData.wikipedia_url, transformedData.imdb_url, transformedData.trailer_url, 
      transformedData.official_site, transformedData.awards, transformedData.budget, 
      transformedData.box_office, id
    ];

    const result = await pool.query(query, values);
    const updatedProduction = result.rows[0];

    console.log('✅ Production updated successfully:', updatedProduction.title);

    res.json({
      success: true,
      data: updatedProduction,
      message: 'Production updated successfully'
    });

  } catch (error) {
    console.error('❌ Error updating production:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to update production',
      details: error.message 
    });
  }
});

// Note: Persons API moved to comprehensive version below (around line 500)

// Institutions API
router.get('/institutions', async (req, res) => {
  try {    const { 
      page = 1, 
      limit = 100, 
      search, 
      sort = 'id',
      order = 'desc' 
    } = req.query;

    // Convert limit to number to ensure proper handling of large values
    const limitNum = parseInt(limit);
    const offset = (page - 1) * limitNum;
    
    let query = 'SELECT * FROM __institution i WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND (
        i.name ILIKE $${paramIndex} 
        OR normalize_text(i.name) ILIKE $${paramIndex + 1}
      )`;
      params.push(`%${search}%`);
      params.push(`%${normalizeText(search)}%`);
      paramIndex += 2;
    }    const validSorts = ['name', 'city', 'id'];
    const validOrders = ['asc', 'desc'];
    
    if (validSorts.includes(sort) && validOrders.includes(order)) {
      query += ` ORDER BY i.${sort} ${order.toUpperCase()}`;
    } else {
      query += ` ORDER BY i.name ASC`;
    }

    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    // Use limitNum instead of raw limit
    params.push(limitNum, offset);
    
    // Log query details for debugging
    // console.log(`📊 Institutions query with limit=${limitNum}, offset=${offset}, total params=${params.length}`);

    const result = await pool.query(query, params);

    // Get total count
    let countQuery = `SELECT COUNT(*) FROM __institution i WHERE 1=1`;
    const countParams = [];

    if (search) {
      countQuery += ` AND (
        i.name ILIKE $1 
        OR normalize_text(i.name) ILIKE $2
      )`;
      countParams.push(`%${search}%`);
      countParams.push(`%${normalizeText(search)}%`);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });  } catch (error) {
    console.error('Institutions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create Institution API
router.post('/institutions', authenticateToken, async (req, res) => {
  try {
    console.log('🏛️ Creating new institution with data:', req.body);
    
    const {
      name,
      name_en,
      type_id,
      county,
      city,
      postal_code,
      address,
      telephone,
      fax,
      email,
      website,
      narrative,
      narrative_en,
      founded_year,
      description,
      director,
      capacity,
      wikipedia_url,
      image_url,
      facebook_url,
      instagram_url,
      youtube_url,
      awards,
      history,
      notable_productions,
      activities,
      achievements
    } = req.body;

    // Validate required fields
    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Institution name is required'
      });
    }

    // Generate a unique code for the institution
    const codeQuery = 'SELECT MAX(CAST(SUBSTRING(code FROM 2) AS INTEGER)) as max_code FROM __institution WHERE code ~ \'^T[0-9]+$\'';
    const codeResult = await pool.query(codeQuery);
    const maxCode = codeResult.rows[0].max_code || 0;
    const newCode = `T${String(maxCode + 1).padStart(6, '0')}`;    const query = `
      INSERT INTO __institution (
        code, name, name_en, type_id, county, city, postal_code, address, 
        telephone, fax, email, website, narrative, narrative_en, 
        founded_year, description, director, capacity, wikipedia_url, 
        image_url, facebook_url, instagram_url, youtube_url, awards, 
        history, notable_productions, activities, achievements,
        last_edit_date
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 
        $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28,
        NOW()
      ) RETURNING *
    `;

    const values = [
      newCode, name, name_en, type_id || '1', county, city, postal_code, address,
      telephone, fax, email, website, narrative, narrative_en,
      founded_year, description, director, capacity, wikipedia_url,
      image_url, facebook_url, instagram_url, youtube_url, awards,
      history, notable_productions, activities, achievements
    ];

    console.log('🏛️ Executing institution insert with values:', values);

    const result = await pool.query(query, values);
    const newInstitution = result.rows[0];

    console.log('✅ Institution created successfully:', newInstitution);

    res.status(201).json({
      success: true,
      data: newInstitution,
      message: 'Institution created successfully'
    });
  } catch (error) {
    console.error('❌ Error creating institution:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to create institution',
      details: error.message 
    });
  }
});

// Update Institution API
router.put('/institutions/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      name_en,
      type_id,
      county,
      city,
      postal_code,
      address,
      telephone,
      fax,
      email,
      website,
      narrative,
      narrative_en,
      founded_year,
      description,
      director,
      capacity,
      wikipedia_url,
      image_url,
      facebook_url,
      instagram_url,
      youtube_url,
      awards,
      history,
      notable_productions,
      activities,
      achievements
    } = req.body;

    console.log('📝 Updating institution:', id, 'with data:', req.body);

    // Check if institution exists
    const checkQuery = 'SELECT * FROM __institution WHERE id = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Institution not found'
      });
    }

    // Validate required fields
    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Institution name is required'
      });
    }

    const query = `
      UPDATE __institution SET
        name = $1, name_en = $2, type_id = $3, county = $4, city = $5, 
        postal_code = $6, address = $7, telephone = $8, fax = $9, email = $10, 
        website = $11, narrative = $12, narrative_en = $13, founded_year = $14, 
        description = $15, director = $16, capacity = $17, wikipedia_url = $18, 
        image_url = $19, facebook_url = $20, instagram_url = $21, youtube_url = $22, 
        awards = $23, history = $24, notable_productions = $25, activities = $26, 
        achievements = $27, last_edit_date = NOW()
      WHERE id = $28
      RETURNING *
    `;

    const values = [
      name, name_en, type_id, county, city, postal_code, address, telephone, 
      fax, email, website, narrative, narrative_en, founded_year, description, 
      director, capacity, wikipedia_url, image_url, facebook_url, instagram_url, 
      youtube_url, awards, history, notable_productions, activities, achievements, id
    ];

    const result = await pool.query(query, values);
    const updatedInstitution = result.rows[0];

    console.log('✅ Institution updated successfully:', updatedInstitution.name);

    res.json({
      success: true,
      data: updatedInstitution,
      message: 'Institution updated successfully'
    });

  } catch (error) {
    console.error('❌ Error updating institution:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to update institution',
      details: error.message 
    });
  }
});

// Delete Institution API
router.delete('/institutions/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log('🗑️ Deleting institution:', id);
    
    // Check if institution exists
    const checkQuery = 'SELECT * FROM __institution WHERE id = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Institution not found'
      });
    }
    
    // Check if institution has any productions (prevent deletion if it has dependencies)
    const productionsCheck = await pool.query('SELECT COUNT(*) FROM __production WHERE institution_id = $1', [id]);
    const productionsCount = parseInt(productionsCheck.rows[0].count);
    
    if (productionsCount > 0) {
      return res.status(409).json({
        success: false,
        error: `Cannot delete institution. It has ${productionsCount} production(s) associated with it.`
      });
    }
    
    // Delete the institution
    const deleteQuery = 'DELETE FROM __institution WHERE id = $1 RETURNING *';
    const deleteResult = await pool.query(deleteQuery, [id]);
    
    console.log('✅ Institution deleted successfully:', deleteResult.rows[0].name);
    
    res.json({
      success: true,
      message: 'Institution deleted successfully',
      data: deleteResult.rows[0]
    });
    
  } catch (error) {
    console.error('❌ Error deleting institution:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to delete institution',
      details: error.message 
    });
  }
});

// Statistics API
router.get('/statistics', async (req, res) => {
  try {
    const [productionsResult, worksResult, personsResult, institutionsResult] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM __production'),
      pool.query('SELECT COUNT(*) FROM __work'),
      pool.query('SELECT COUNT(*) FROM __person'),
      pool.query('SELECT COUNT(*) FROM __institution')
    ]);

    const statistics = {
      productions: parseInt(productionsResult.rows[0].count),
      works: parseInt(worksResult.rows[0].count),
      persons: parseInt(personsResult.rows[0].count),
      institutions: parseInt(institutionsResult.rows[0].count)
    };

    res.json({
      success: true,
      data: statistics
    });
  } catch (error) {
    console.error('Statistics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Public AI Status API - Check if AI features are enabled (no authentication required)
router.get('/ai/status', async (req, res) => {
  try {
    console.log('🤖 Public AI status check requested');
    
    // Create AI settings table if it doesn't exist
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS ai_settings (
        id SERIAL PRIMARY KEY,
        enabled BOOLEAN DEFAULT true,
        max_tokens INTEGER DEFAULT 1500,
        temperature DECIMAL(3,2) DEFAULT 0.7,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_by UUID REFERENCES directus_users(id)
      )
    `;
    
    await pool.query(createTableQuery);
    
    // Get current AI settings
    let settingsResult = await pool.query('SELECT * FROM ai_settings ORDER BY id DESC LIMIT 1');
    
    if (settingsResult.rows.length === 0) {
      // Create default settings
      await pool.query(`
        INSERT INTO ai_settings (enabled, max_tokens, temperature)
        VALUES (true, 1500, 0.7)
      `);
      settingsResult = await pool.query('SELECT * FROM ai_settings ORDER BY id DESC LIMIT 1');
    }
    
    const settings = settingsResult.rows[0];
    
    res.json({
      success: true,
      data: {
        enabled: settings.enabled
      }
    });
  } catch (error) {
    console.error('❌ Error getting public AI status:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get AI status'
    });
  }
});

// Image upload endpoint - save to PostgreSQL database
const multer = require('multer');

// Configure multer for memory storage (we'll save to DB, not disk)
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    // Check if file is an image
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

router.post('/images/upload', upload.single('image'), async (req, res) => {
  try {
    console.log('📸 Received image upload request');
    
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No image file provided' });
    }
    
    console.log('📸 Processing file:', req.file.originalname, 'Size:', req.file.size, 'Type:', req.file.mimetype);
    
    // Generate unique ID and filename
    const fileId = uuidv4();
    const timestamp = Date.now();
    const extension = req.file.originalname.split('.').pop() || 'jpg';
    const diskFilename = `${timestamp}-${Math.round(Math.random() * 1E9)}.${extension}`;
      // Insert into directus_files table with binary data
    const insertFileQuery = `
      INSERT INTO directus_files (
        id, storage, filename_disk, filename_download, title, type, 
        filesize, width, height, data, created_on, modified_on, uploaded_on
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW(), NOW())
      RETURNING id, filename_disk, filename_download, filesize, type
    `;
    
    const fileResult = await pool.query(insertFileQuery, [
      fileId,
      'database', // storage type - indicating it's stored in database
      diskFilename, // filename on disk
      req.file.originalname, // original filename
      req.file.originalname.split('.')[0], // title (filename without extension)
      req.file.mimetype, // MIME type
      req.file.size, // file size
      null, // width (we could parse this from image if needed)
      null, // height (we could parse this from image if needed)
      req.file.buffer // binary data from multer memory storage
    ]);
    
    console.log('✅ File saved to database:', fileResult.rows[0]);
    
    // Generate file info for response
    const fileInfo = {
      id: fileResult.rows[0].id,
      filename: fileResult.rows[0].filename_disk,
      originalname: fileResult.rows[0].filename_download,
      size: fileResult.rows[0].filesize,
      mimetype: fileResult.rows[0].type,
      path: `/api/files/${fileResult.rows[0].id}`, // API endpoint to serve the file
      url: `/api/files/${fileResult.rows[0].id}` // Same as path for compatibility
    };
    
    console.log('✅ Image upload successful:', fileInfo);
    
    res.json({
      success: true,
      file: fileInfo,
      message: 'Image uploaded successfully'
    });
    
  } catch (error) {
    console.error('❌ Upload endpoint error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      details: error.message
    });
  }
});

// Associate image with person
router.post('/person/:personId/images', async (req, res) => {
  try {
    const { personId } = req.params;
    const { image_id, title = '', description = '' } = req.body;
    
    console.log('🔗 Associating image', image_id, 'with person', personId);
    
    // Insert into __person_image table
    const insertQuery = `
      INSERT INTO __person_image (person_id, image_id, title, description, position, rank)
      VALUES ($1, $2, $3, $4, 0, 0)
      RETURNING id
    `;
    
    const result = await pool.query(insertQuery, [personId, image_id, title, description]);
    
    res.json({
      success: true,
      association_id: result.rows[0].id,
      message: 'Image associated with person successfully'
    });
    
  } catch (error) {
    console.error('❌ Image association error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to associate image with person',
      details: error.message
    });
  }
});

// Gallery endpoints
router.get('/images/gallery/person/:personId', async (req, res) => {
  try {
    const { personId } = req.params;
    console.log('📷 Getting gallery for person:', personId);    // Get images associated with person
    const galleryQuery = `
      SELECT 
        pi.id as association_id,
        pi.title,
        pi.description,
        pi.position,
        f.id,
        f.filename_disk,
        f.filename_download,
        f.filesize,
        f.type,        f.created_on
      FROM __person_image pi
      JOIN directus_files f ON pi.image_id::text = f.id::text
      WHERE pi.person_id = $1::bigint
      ORDER BY pi.position ASC, pi.id DESC
    `;
    
    const result = await pool.query(galleryQuery, [personId]);
    
    const images = result.rows.map(row => ({
      id: row.id,
      url: `/api/files/${row.id}`,
      filename: row.filename_download,
      size: row.filesize,
      type: row.type,
      title: row.title,
      description: row.description,
      uploadedAt: row.created_on,
      association_id: row.association_id
    }));
    
    res.json({
      success: true,
      images: images,
      message: 'Gallery loaded successfully'
    });
    
  } catch (error) {
    console.error('❌ Gallery load error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load gallery',
      details: error.message
    });
  }
});

router.delete('/images/gallery/:imageId', async (req, res) => {
  try {
    const { imageId } = req.params;
    console.log('🗑️ Deleting image:', imageId);
      // Delete from __person_image table (this will remove the association)
    const deleteAssociationQuery = 'DELETE FROM __person_image WHERE image_id = $1';
    await pool.query(deleteAssociationQuery, [imageId]);
    
    // Optionally delete from directus_files as well (be careful - this deletes the file permanently)
    const deleteFileQuery = 'DELETE FROM directus_files WHERE id = $1';
    await pool.query(deleteFileQuery, [imageId]);
    
    res.json({
      success: true,
      message: 'Image deleted successfully'
    });
      } catch (error) {
    console.error('❌ Image delete error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete image',
      details: error.message
    });
  }
});

// Serve image files from database
router.get('/files/:fileId', async (req, res) => {
  try {
    const { fileId } = req.params;
    console.log('📁 Serving file from database:', fileId);
    
    // Get file info and binary data from database
    const fileQuery = 'SELECT id, filename_disk, filename_download, type, filesize, data, storage FROM directus_files WHERE id = $1';
    const fileResult = await pool.query(fileQuery, [fileId]);
    
    if (fileResult.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'File not found' 
      });
    }
    
    const fileData = fileResult.rows[0];
    
    // Handle external URLs (stored in filename_disk for external storage type)
    if (fileData.storage === 'external' && fileData.filename_disk) {
      // For external files, redirect to the original URL
      console.log('🔗 Redirecting to external URL:', fileData.filename_disk);
      return res.redirect(fileData.filename_disk);
    }
    
    // Handle regular uploaded files (binary data in database)
    if (!fileData.data) {
      return res.status(404).json({ 
        success: false, 
        error: 'File data not found' 
      });
    }
    
    // Set proper headers for image serving
    res.setHeader('Content-Type', fileData.type || 'application/octet-stream');
    res.setHeader('Content-Length', fileData.filesize || fileData.data.length);
    res.setHeader('Content-Disposition', `inline; filename="${fileData.filename_download}"`);
    res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
    res.setHeader('ETag', `"${fileId}"`); // Add ETag for better caching
    
    // Send the binary data directly
    res.send(fileData.data);
    
  } catch (error) {
    console.error('❌ File serving error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to serve file',
      details: error.message
    });
  }
});

// PERSONS CRUD ENDPOINTS

// GET /persons - Lista persoane cu filtrare și paginare
router.get('/persons', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      search, 
      profession,
      nationality,
      sort = 'last_name',
      order = 'asc' 
    } = req.query;

    const offset = (page - 1) * limit;
    let query = `
      SELECT p.*, c.name as country_name
      FROM __person p
      LEFT JOIN __country c ON p.country_id = c.id
      WHERE 1=1
    `;
    
    const params = [];
    let paramIndex = 1;    // Add search filter with support for full names and normalized search (without diacritics)
    if (search) {
      const normalizedSearch = normalizeText(search);
      
      query += ` AND (
        p.first_name ILIKE $${paramIndex} 
        OR p.last_name ILIKE $${paramIndex}
        OR CONCAT(p.first_name, ' ', p.last_name) ILIKE $${paramIndex}
        OR CONCAT(p.last_name, ' ', p.first_name) ILIKE $${paramIndex}
        OR normalize_text(p.first_name) ILIKE $${paramIndex + 1}
        OR normalize_text(p.last_name) ILIKE $${paramIndex + 1}
        OR normalize_text(CONCAT(p.first_name, ' ', p.last_name)) ILIKE $${paramIndex + 1}
        OR normalize_text(CONCAT(p.last_name, ' ', p.first_name)) ILIKE $${paramIndex + 1}
      )`;
      
      params.push(`%${search}%`);
      params.push(`%${normalizedSearch}%`);
      paramIndex += 2;
    }

    // Add profession filter (search in qualifier field)
    if (profession) {
      query += ` AND p.qualifier ILIKE $${paramIndex}`;
      params.push(`%${profession}%`);
      paramIndex++;
    }

    // Add country filter
    if (nationality) {
      query += ` AND c.name ILIKE $${paramIndex}`;
      params.push(`%${nationality}%`);
      paramIndex++;
    }    // Note: sex field doesn't exist in current schema, skip sex filter for now

    // Add sorting
    const validSorts = ['id', 'last_name', 'first_name', 'dates'];
    const validOrders = ['asc', 'desc'];
    
    if (validSorts.includes(sort) && validOrders.includes(order)) {
      query += ` ORDER BY p.${sort} ${order.toUpperCase()}`;
    } else {
      query += ` ORDER BY p.last_name ASC`;
    }

    // Add pagination
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    // Get total count
    let countQuery = `
      SELECT COUNT(*) 
      FROM __person p
      LEFT JOIN __country c ON p.country_id = c.id
      WHERE 1=1
    `;
    
    const countParams = [];
    let countParamIndex = 1;    if (search) {
      countQuery += ` AND (
        p.first_name ILIKE $${countParamIndex} 
        OR p.last_name ILIKE $${countParamIndex}
        OR CONCAT(p.first_name, ' ', p.last_name) ILIKE $${countParamIndex}
        OR CONCAT(p.last_name, ' ', p.first_name) ILIKE $${countParamIndex}
      )`;
      countParams.push(`%${search}%`);
      countParamIndex++;
    }

    if (profession) {
      countQuery += ` AND p.qualifier ILIKE $${countParamIndex}`;
      countParams.push(`%${profession}%`);
      countParamIndex++;
    }

    if (nationality) {
      countQuery += ` AND c.name ILIKE $${countParamIndex}`;
      countParams.push(`%${nationality}%`);
    }    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);    // Transform data to match frontend expectations with image support and caching
    
    const transformedData = await Promise.all(result.rows.map(async (person) => {
      // Try to get the person's profile image from __person_image table with caching
      let profileImage = null;
      const cacheKey = `person_image_${person.id}`;
      
      // Check cache first
      if (personImageCache.has(cacheKey)) {
        profileImage = personImageCache.get(cacheKey);
      //  console.log(`🎯 Using cached image for person ${person.id}`);
      } else {
        try {
          console.log(`🔍 Looking for image for person ${person.id}`);          const imageQuery = `
            SELECT f.id, f.filename_disk, f.filename_download, f.type
            FROM __person_image pi
            JOIN directus_files f ON pi.image_id::text = f.id::text
            WHERE pi.person_id = $1::bigint
            ORDER BY pi.position ASC, pi.id ASC
            LIMIT 1
          `;
          const imageResult = await pool.query(imageQuery, [person.id]);
          console.log(`🔍 Image query result for person ${person.id}:`, imageResult.rows.length, 'rows');
          
          if (imageResult.rows.length > 0) {
            const imageFile = imageResult.rows[0];
            profileImage = `/api/files/${imageFile.id}`;
            console.log(`✅ Found image for person ${person.id}: ${profileImage}`);
          } else {
            console.log(`❌ No image found for person ${person.id}`);          }
          
          // Cache the result (even if null) to prevent repeated queries
          personImageCache.set(cacheKey, profileImage);
          
        } catch (imageError) {
          console.warn('Could not load image for person', person.id, ':', imageError.message);
          // Cache the null result to prevent repeated queries
          personImageCache.set(cacheKey, null);
        }
      }      return {
        ...person,
        profession: person.qualifier, // Map qualifier to profession
        country: person.country_name, // Map country_name to country
        // Include all AI enhanced fields from database
        birthPlace: person.birth_place,
        deathPlace: person.death_place,
        nationality: person.nationality || person.country_name,
        // Include all the new AI fields
        education: person.education,
        awards: person.awards,
        achievements: person.achievements,
        career_highlights: person.career_highlights,
        wikipedia_url: person.wikipedia_url,
        imdb_url: person.imdb_url,
        cinemagia_url: person.cinemagia_url,
        birth_year: person.birth_year,
        death_year: person.death_year,
        other_names: person.other_names,
        sex: person.sex,
        image_url: person.image_url,
        image: profileImage // Include profile image if available
      };
    }));

    res.json({
      success: true,
      data: transformedData,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('❌ Persons error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /persons/:id - Persoană specifică
router.get('/persons/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      SELECT p.*, c.name as country_name
      FROM __person p
      LEFT JOIN __country c ON p.country_id = c.id
      WHERE p.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Person not found' });
    }

    // Try to get the person's profile image from __person_image table
    let profileImage = null;
    try {      const imageQuery = `
        SELECT f.id, f.filename_disk, f.filename_download, f.type
        FROM __person_image pi
        JOIN directus_files f ON pi.image_id::text = f.id::text
        WHERE pi.person_id = $1
        ORDER BY pi.position ASC, pi.id ASC
        LIMIT 1
      `;
      const imageResult = await pool.query(imageQuery, [id]);
      if (imageResult.rows.length > 0) {
        const imageFile = imageResult.rows[0];
        profileImage = `/api/files/${imageFile.id}`;
      }
    } catch (imageError) {
      console.warn('Could not load image for person', id, ':', imageError.message);
    }    const transformedData = {
      ...result.rows[0],
      profession: result.rows[0].qualifier, // Map qualifier to profession
      country: result.rows[0].country_name, // Map country_name to country
      // Include all AI enhanced fields from database
      birthPlace: result.rows[0].birth_place,
      deathPlace: result.rows[0].death_place,
      nationality: result.rows[0].nationality || result.rows[0].country_name,
      // Include all the new AI fields
      education: result.rows[0].education,
      awards: result.rows[0].awards,
      achievements: result.rows[0].achievements,
      career_highlights: result.rows[0].career_highlights,
      wikipedia_url: result.rows[0].wikipedia_url,
      imdb_url: result.rows[0].imdb_url,
      cinemagia_url: result.rows[0].cinemagia_url,
      birth_year: result.rows[0].birth_year,
      death_year: result.rows[0].death_year,
      other_names: result.rows[0].other_names,
      sex: result.rows[0].sex,
      image_url: result.rows[0].image_url,
      image: profileImage // Include profile image if available
    };

    res.json({ 
      success: true,
      data: transformedData 
    });

  } catch (error) {
    console.error('❌ Error fetching person:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /persons - Creare persoană nouă
router.post('/persons', authenticateToken, requireModerator, async (req, res) => {
  try {
    console.log('📝 Creating new person with data:', req.body);
    console.log('👤 User creating person:', {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      institution_id: req.user.institution_id
    });
      // Map frontend field names to backend field names
    const {
      first_name,
      last_name,
      firstName,
      lastName,
      qualification,
      profession,
      birth_date,
      death_date,
      birth_year,
      death_year,
      biography,
      description,
      nationality,
      country_id,
      image_url,
      imageUrl, // Frontend sends imageUrl, we need to map it
      forceDuplicateCreation // Flag to force creation despite duplicates
    } = req.body;

    // Use frontend field names as fallback
    const finalFirstName = first_name || firstName;
    const finalLastName = last_name || lastName;
    const finalImageUrl = image_url || imageUrl;if (!finalFirstName || !finalLastName) {
      return res.status(400).json({ 
        success: false,
        error: 'first_name and last_name are required' 
      });    }

    // Skip duplicate detection if forceDuplicateCreation flag is set
    if (!forceDuplicateCreation) {
      // Check for potential duplicates based on contextual data
      const duplicateCheckQuery = `
        SELECT p.*, c.name as country_name
        FROM __person p
        LEFT JOIN __country c ON p.country_id = c.id
        WHERE p.first_name ILIKE $1 AND p.last_name ILIKE $2
      `;
      
      const duplicateResult = await pool.query(duplicateCheckQuery, [finalFirstName, finalLastName]);
    
    if (duplicateResult.rows.length > 0) {
      // Build dates string for comparison
      let datesStringForCheck = '';
      if (birth_year && death_year) {
        datesStringForCheck = `${birth_year} - ${death_year}`;
      } else if (birth_year) {
        datesStringForCheck = `${birth_year} - `;
      } else if (birth_date && death_date) {
        const birthYear = new Date(birth_date).getFullYear();
        const deathYear = new Date(death_date).getFullYear();
        datesStringForCheck = `${birthYear} - ${deathYear}`;
      } else if (birth_date) {
        const birthYear = new Date(birth_date).getFullYear();
        datesStringForCheck = `${birthYear} - `;
      }
      
      // Check for contextual matches (same dates, profession, or country)
      const potentialDuplicates = duplicateResult.rows.filter(existingPerson => {
        const sameOrSimilarDates = existingPerson.dates && datesStringForCheck && 
          (existingPerson.dates === datesStringForCheck || 
           existingPerson.dates.includes(birth_year) || 
           datesStringForCheck.includes(existingPerson.dates.split(' - ')[0]));
        
        const sameProfession = existingPerson.qualifier && (profession || qualification) &&
          existingPerson.qualifier.toLowerCase().includes((profession || qualification).toLowerCase());
        
        const sameCountry = existingPerson.country_id && country_id &&
          existingPerson.country_id === country_id;
        
        return sameOrSimilarDates || sameProfession || sameCountry;
      });
      
      if (potentialDuplicates.length > 0) {
        return res.status(409).json({
          success: false,
          error: 'Possible duplicate person detected',
          message: 'Există deja o persoană cu numele similar și date contextuale asemănătoare în baza de date.',
          duplicates: potentialDuplicates.map(dup => ({
            id: dup.id,
            name: `${dup.first_name} ${dup.last_name}`,
            dates: dup.dates,
            profession: dup.qualifier,
            country: dup.country_name,
            biography: dup.biography ? dup.biography.substring(0, 100) + '...' : null
          })),
          suggestion: 'Verificați dacă această persoană există deja în sistem sau dacă sunt persoane diferite cu același nume.'        });
      } else {
        // Same name but different context - log warning but allow creation
        console.log('⚠️ Creating person with same name but different context:', {
          new: `${finalFirstName} ${finalLastName}`,
          existing: duplicateResult.rows.map(p => `${p.first_name} ${p.last_name} (${p.dates})`).join(', ')        });      }    } else {
      console.log('🔄 Forcing duplicate creation as requested by user');
    }
    } // End of !forceDuplicateCreation check
    // End of duplicate check

    // Build dates string from available data
    let datesString = '';
    if (birth_year && death_year) {
      datesString = `${birth_year} - ${death_year}`;
    } else if (birth_year) {
      datesString = `${birth_year} - `;
    } else if (birth_date && death_date) {
      const birthYear = new Date(birth_date).getFullYear();
      const deathYear = new Date(death_date).getFullYear();
      datesString = `${birthYear} - ${deathYear}`;
    } else if (birth_date) {
      const birthYear = new Date(birth_date).getFullYear();
      datesString = `${birthYear} - `;
    }

    // Map profession/qualification to qualifier field
    const qualifierValue = profession || qualification || '';

    // Use biography or description for biography field
    const biographyValue = biography || description || '';

    // Map country 
    let countryIdValue = country_id;
    if (!countryIdValue && nationality) {
      const countryMapping = {
        'Română': 122,
        'România': 122,
        'Romanian': 122,
        'Germană': 45,
        'Germania': 45,
        'Franceză': 75,
        'Franța': 75,
        'Italiană': 108,
        'Italia': 108
      };
      countryIdValue = countryMapping[nationality] || null;
    }

    // Set actor flag based on profession
    const actorFlag = profession && profession.toLowerCase().includes('actor');    const insertQuery = `
      INSERT INTO __person (
        first_name, last_name, dates, qualifier, country_id, biography, actor, 
        education, awards, achievements, career_highlights, birth_place, death_place,
        wikipedia_url, imdb_url, cinemagia_url, birth_year, death_year, 
        other_names, sex, nationality, image_url, institution_id, created_by, last_edit_date
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, NOW()
      ) RETURNING *
    `;    const values = [
      finalFirstName,
      finalLastName, 
      datesString,
      qualifierValue,
      countryIdValue,
      biographyValue,
      actorFlag,
      req.body.education,
      req.body.awards,
      req.body.achievements,
      req.body.career_highlights,
      req.body.birth_place,
      req.body.death_place,
      req.body.wikipedia_url,
      req.body.imdb_url,
      req.body.cinemagia_url,
      req.body.birth_year,
      req.body.death_year,
      req.body.other_names,
      req.body.sex,
      req.body.nationality,
      finalImageUrl,
      req.body.institution_id || req.user?.institution_id || null, // Use provided institution or user's institution
      req.user?.id || null // Set created_by to current user
    ];

    const result = await pool.query(insertQuery, values);
    const newPerson = result.rows[0];    console.log('✅ Person created successfully:', newPerson.id);

    // If an image_url was provided, check if it's already an uploaded file or external URL
    if (finalImageUrl && finalImageUrl.trim() !== '') {
      try {
        console.log('🖼️ Processing image URL for new person:', finalImageUrl);
        
        let imageIdToAssociate = null;
        
        // Check if this is already an uploaded file (starts with /api/files/)
        if (finalImageUrl.startsWith('/api/files/')) {
          // Extract the file ID from the URL
          const fileId = finalImageUrl.replace('/api/files/', '');
          console.log('📁 Using existing uploaded file ID:', fileId);
          imageIdToAssociate = fileId;
        } else {
          // This is an external URL, create a new external file record
          const imageId = uuidv4();
          const insertImageQuery = `
            INSERT INTO directus_files (
              id, storage, filename_disk, filename_download, title, type, 
              filesize, created_on, modified_on, uploaded_on
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW(), NOW())
            RETURNING id
          `;
          
          const imageFilename = `external-${Date.now()}.jpg`;
          const imageValues = [
            imageId,
            'external', // storage type for external URLs
            finalImageUrl, // store the actual URL in filename_disk for external files
            imageFilename, // display filename
            `${finalFirstName} ${finalLastName} - Profile Image`, // title
            'image/jpeg', // default type for external images
            0 // unknown file size for external URLs
          ];
          
          await pool.query(insertImageQuery, imageValues);
          console.log('✅ External image file record created:', imageId);
          imageIdToAssociate = imageId;
        }
          // Associate the image with the person
        if (imageIdToAssociate) {
          const associateImageQuery = `
            INSERT INTO __person_image (person_id, image_id, title, description, position, rank)
            VALUES ($1, $2, $3, $4, 0, 0)
          `;
          
          console.log('🔗 Attempting to associate image:', {
            person_id: newPerson.id,
            image_id: imageIdToAssociate,
            title: 'Profile Image',
            description: `Profile image for ${finalFirstName} ${finalLastName}`
          });
          
          const associationResult = await pool.query(associateImageQuery, [
            newPerson.id, 
            imageIdToAssociate,
            'Profile Image', 
            `Profile image for ${finalFirstName} ${finalLastName}`
          ]);
          
          console.log('✅ Image associated with person successfully, file ID:', imageIdToAssociate);
          console.log('📊 Association result:', associationResult.rowCount, 'rows inserted');
          
          // Add image info to response
          newPerson.image = `/api/files/${imageIdToAssociate}`;
        }
        
      } catch (imageError) {
        console.warn('⚠️ Failed to process image for person, but person was created:', imageError.message);
        // Don't fail the person creation if image processing fails
      }
    }    res.status(201).json({
      success: true,
      data: newPerson,
      message: 'Person created successfully'
    });

  } catch (error) {
    console.error('❌ Error creating person:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// PUT /persons/:id - Actualizare persoană
router.put('/persons/:id', authenticateToken, requireModerator, async (req, res) => {
  try {
    const { id } = req.params;
    console.log('📝 Updating person:', id, 'with data:', req.body);
    console.log('👤 User updating person:', {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      institution_id: req.user.institution_id
    });const {
      first_name,
      last_name,
      qualification,
      profession,
      birth_date,
      death_date,
      birth_year,
      death_year,
      biography,
      description,
      nationality,
      country_id,
      // AI enhanced fields
      education,
      awards,
      achievements,
      career_highlights,
      birth_place,
      death_place,
      wikipedia_url,
      imdb_url,
      cinemagia_url,
      other_names,
      sex,
      image_url
    } = req.body;

    // Check for potential duplicates (excluding current person)
    if (first_name && last_name) {
      const duplicateCheckQuery = `
        SELECT p.*, c.name as country_name
        FROM __person p
        LEFT JOIN __country c ON p.country_id = c.id
        WHERE p.first_name ILIKE $1 AND p.last_name ILIKE $2 AND p.id != $3
      `;
      
      const duplicateResult = await pool.query(duplicateCheckQuery, [first_name, last_name, id]);
      
      if (duplicateResult.rows.length > 0) {
        // Build dates string for comparison
        let datesStringForCheck = '';
        if (birth_year && death_year) {
          datesStringForCheck = `${birth_year} - ${death_year}`;
        } else if (birth_year) {
          datesStringForCheck = `${birth_year} - `;
        } else if (birth_date && death_date) {
          const birthYear = new Date(birth_date).getFullYear();
          const deathYear = new Date(death_date).getFullYear();
          datesStringForCheck = `${birthYear} - ${deathYear}`;
        } else if (birth_date) {
          const birthYear = new Date(birth_date).getFullYear();
          datesStringForCheck = `${birthYear} - `;
        }
        
        // Check for contextual matches
        const potentialDuplicates = duplicateResult.rows.filter(existingPerson => {
          const sameOrSimilarDates = existingPerson.dates && datesStringForCheck && 
            (existingPerson.dates === datesStringForCheck || 
             existingPerson.dates.includes(birth_year) || 
             datesStringForCheck.includes(existingPerson.dates.split(' - ')[0]));
          
          const sameProfession = existingPerson.qualifier && (profession || qualification) &&
            existingPerson.qualifier.toLowerCase().includes((profession || qualification).toLowerCase());
          
          const sameCountry = existingPerson.country_id && country_id &&
            existingPerson.country_id === country_id;
          
          return sameOrSimilarDates || sameProfession || sameCountry;
        });
        
        if (potentialDuplicates.length > 0) {
          return res.status(409).json({
            success: false,
            error: 'Possible duplicate person detected during update',
            message: 'Modificările propuse ar crea o duplicare cu o persoană existentă în baza de date.',
            duplicates: potentialDuplicates.map(dup => ({
              id: dup.id,
              name: `${dup.first_name} ${dup.last_name}`,
              dates: dup.dates,
              profession: dup.qualifier,
              country: dup.country_name,
              biography: dup.biography ? dup.biography.substring(0, 100) + '...' : null
            })),
            suggestion: 'Verificați dacă această persoană există deja în sistem sau modificați datele pentru a le diferenția.'
          });
        }
      }
    }

    // Build dates string from available data
    let datesString = '';
    if (birth_year && death_year) {
      datesString = `${birth_year} - ${death_year}`;
    } else if (birth_year) {
      datesString = `${birth_year} - `;
    } else if (birth_date && death_date) {
      const birthYear = new Date(birth_date).getFullYear();
      const deathYear = new Date(death_date).getFullYear();
      datesString = `${birthYear} - ${deathYear}`;
    } else if (birth_date) {
      const birthYear = new Date(birth_date).getFullYear();
      datesString = `${birthYear} - `;
    }

    // Map profession/qualification to qualifier field
    const qualifierValue = profession || qualification || '';

    // Use biography or description for biography field
    const biographyValue = biography || description || '';

    // Map country 
    let countryIdValue = country_id;
    if (!countryIdValue && nationality) {
      const countryMapping = {
        'Română': 122,
        'România': 122,
        'Romanian': 122,
        'Germană': 45,
        'Germania': 45,
        'Franceză': 75,
        'Franța': 75,
        'Italiană': 108,
        'Italia': 108
      };
      countryIdValue = countryMapping[nationality] || null;
    }

    // Set actor flag based on profession
    const actorFlag = profession && profession.toLowerCase().includes('actor');

    const updateQuery = `
      UPDATE __person SET
        first_name = $1,
        last_name = $2,
        dates = $3,
        qualifier = $4,
        country_id = $5,
        biography = $6,
        actor = $7,
        education = $8,
        awards = $9,
        achievements = $10,
        career_highlights = $11,
        birth_place = $12,
        death_place = $13,
        wikipedia_url = $14,
        imdb_url = $15,
        cinemagia_url = $16,
        birth_year = $17,
        death_year = $18,
        other_names = $19,
        sex = $20,
        nationality = $21,
        image_url = $22,
        last_edit_date = NOW()
      WHERE id = $23
      RETURNING *
    `;

    const values = [
      first_name,
      last_name,
      datesString,
      qualifierValue,
      countryIdValue,
      biographyValue,
      actorFlag,
      education,
      awards,
      achievements,
      career_highlights,
      birth_place,
      death_place,
      wikipedia_url,
      imdb_url,
      cinemagia_url,
      birth_year,
      death_year,
      other_names,
      sex,
      nationality,
      image_url,
      id
    ];

    const result = await pool.query(updateQuery, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'Person not found' 
      });
    }

    console.log('✅ Person updated successfully:', id);

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Person updated successfully'
    });

  } catch (error) {
    console.error('❌ Error updating person:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// DELETE /persons/:id - Ștergere persoană
router.delete('/persons/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query('DELETE FROM __person WHERE id = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Person not found' });
    }

    res.json({ 
      success: true,
      message: 'Person deleted successfully' 
    });
  } catch (error) {
    console.error('❌ Error deleting person:', error);
    res.status(500).json({ error: error.message });
  }
});

// ====================================
// WORKS ENDPOINTS
// ====================================

// GET /works - Listare lucrări cu filtrare și paginare
router.get('/works', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = '',
      author = '',
      category = '',
      genre = '',
      language = '',
      year = '',
      sort = 'name_ro',
      order = 'asc'
    } = req.query;

    const offset = (page - 1) * limit;    // Build dynamic query with filters
    let query = `
      SELECT 
        w.*,
        wc.name as category_name,
        STRING_AGG(
          CONCAT(p.first_name, ' ', p.last_name), 
          ', ' ORDER BY wa.id ASC
        ) as authors_names
      FROM __work w
      LEFT JOIN __work_category wc ON w.category_id = wc.id
      LEFT JOIN __work_author wa ON w.id = wa.work_id
      LEFT JOIN __person p ON wa.author_id = p.id
      WHERE 1=1
    `;

    const params = [];
    let paramIndex = 1;

    // Add search filter with enhanced diacritics support
    if (search) {
      query += ` AND (
        w.name_ro ILIKE $${paramIndex} 
        OR w.name_original ILIKE $${paramIndex}
        OR w.description ILIKE $${paramIndex}
        OR normalize_text(w.name_ro) ILIKE $${paramIndex + 1}
        OR normalize_text(w.name_original) ILIKE $${paramIndex + 1}
        OR normalize_text(w.description) ILIKE $${paramIndex + 1}
      )`;
      params.push(`%${search}%`);
      params.push(`%${normalizeText(search)}%`);
      paramIndex += 2;
    }

    // Add category filter
    if (category) {
      query += ` AND wc.name ILIKE $${paramIndex}`;
      params.push(`%${category}%`);
      paramIndex++;
    }

    // Add genre filter
    if (genre) {
      query += ` AND w.genre ILIKE $${paramIndex}`;
      params.push(`%${genre}%`);
      paramIndex++;
    }

    // Add language filter
    if (language) {
      query += ` AND w.language ILIKE $${paramIndex}`;
      params.push(`%${language}%`);
      paramIndex++;
    }

    // Add year filter
    if (year) {
      query += ` AND (w.year_written = $${paramIndex} OR w.publication_year = $${paramIndex})`;
      params.push(year);
      paramIndex++;
    }

    // Group by work fields
    query += ` GROUP BY w.id, wc.name`;

    // Add sorting
    const validSorts = ['id', 'name_ro', 'name_original', 'year_written', 'publication_year'];
    const validOrders = ['asc', 'desc'];
    
    if (validSorts.includes(sort) && validOrders.includes(order)) {
      query += ` ORDER BY w.${sort} ${order.toUpperCase()}`;
    } else {
      query += ` ORDER BY w.name_ro ASC`;
    }

    // Add pagination
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);    // Get total count
    let countQuery = `
      SELECT COUNT(DISTINCT w.id) 
      FROM __work w
      LEFT JOIN __work_category wc ON w.category_id = wc.id
      LEFT JOIN __work_author wa ON w.id = wa.work_id
      LEFT JOIN __person p ON wa.author_id = p.id
      WHERE 1=1
    `;
    
    const countParams = [];
    let countParamIndex = 1;

    if (search) {
      countQuery += ` AND (
        w.name_ro ILIKE $${countParamIndex} 
        OR w.name_original ILIKE $${countParamIndex}
        OR w.description ILIKE $${countParamIndex}
      )`;
      countParams.push(`%${search}%`);
      countParamIndex++;
    }

    if (category) {
      countQuery += ` AND wc.name ILIKE $${countParamIndex}`;
      countParams.push(`%${category}%`);
      countParamIndex++;
    }

    if (genre) {
      countQuery += ` AND w.genre ILIKE $${countParamIndex}`;
      countParams.push(`%${genre}%`);
      countParamIndex++;
    }

    if (language) {
      countQuery += ` AND w.language ILIKE $${countParamIndex}`;
      countParams.push(`%${language}%`);
      countParamIndex++;
    }

    if (year) {
      countQuery += ` AND (w.year_written = $${countParamIndex} OR w.publication_year = $${countParamIndex})`;
      countParams.push(year);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    // Transform data to match frontend expectations
    const transformedData = result.rows.map(work => ({
      ...work,
      title: work.name_ro,
      originalTitle: work.name_original,
      category: work.category_name,
      authors: work.authors_names ? work.authors_names.split(', ') : [],
      yearWritten: work.year_written,
      publicationYear: work.publication_year,
      publicationPlace: work.publication_place,
      imageUrl: work.image_url,
      wikipediaUrl: work.wikipedia_url,
      websiteUrl: work.website_url
    }));

    console.log(`✅ Found ${result.rows.length} works (total: ${total})`);

    res.json({
      success: true,
      works: transformedData,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('❌ Error fetching works:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// GET /works/:id - Obținere lucrare specifică
router.get('/works/:id', async (req, res) => {
  try {
    const { id } = req.params;    const query = `
      SELECT 
        w.*,
        wc.name as category_name,
        json_agg(
          json_build_object(
            'id', p.id,
            'name', CONCAT(p.first_name, ' ', p.last_name),
            'role', wa.role
          )
        ) FILTER (WHERE p.id IS NOT NULL) as authors
      FROM __work w
      LEFT JOIN __work_category wc ON w.category_id = wc.id
      LEFT JOIN __work_author wa ON w.id = wa.work_id
      LEFT JOIN __person p ON wa.author_id = p.id
      WHERE w.id = $1
      GROUP BY w.id, wc.name
    `;

    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'Work not found' 
      });
    }

    const work = result.rows[0];

    // Transform data to match frontend expectations
    const transformedWork = {
      ...work,
      title: work.name_ro,
      originalTitle: work.name_original,
      category: work.category_name,
      authors: work.authors || [],
      yearWritten: work.year_written,
      publicationYear: work.publication_year,
      publicationPlace: work.publication_place,
      imageUrl: work.image_url,
      wikipediaUrl: work.wikipedia_url,
      websiteUrl: work.website_url
    };

    res.json({
      success: true,
      data: transformedWork
    });

  } catch (error) {
    console.error('❌ Error fetching work:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// POST /works - Creare lucrare nouă
router.post('/works', authenticateToken, requireModerator, async (req, res) => {
  try {
    const {
      name_ro,
      name_original,
      category_id,
      description,
      description_en,
      short_desc,
      short_desc_en,
      genre,
      language,
      year_written,
      publication_year,
      publication_place,
      publisher,
      isbn,
      pages,
      image_url,
      wikipedia_url,
      website_url,
      goodreads_url,
      historical_context,
      literary_analysis,
      reception_impact,
      notable_quotes,
      authors = []
    } = req.body;    // Helper function to sanitize integer values
    const sanitizeInteger = (value) => {
      if (value === null || value === undefined || value === '') {
        return null;
      }
      const parsed = parseInt(value, 10);
      return isNaN(parsed) ? null : parsed;
    };

    // Validate required fields
    if (!name_ro) {
      return res.status(400).json({ 
        success: false,
        error: 'Name in Romanian is required' 
      });
    }

    // Sanitize integer fields
    const sanitizedCategoryId = sanitizeInteger(category_id);
    const sanitizedYearWritten = sanitizeInteger(year_written);
    const sanitizedPublicationYear = sanitizeInteger(publication_year);
    const sanitizedPages = sanitizeInteger(pages);

    // Insert work
    const insertQuery = `
      INSERT INTO __work (
        name_ro, name_original, category_id, description, description_en,
        short_desc, short_desc_en, genre, language, year_written,
        publication_year, publication_place, publisher, isbn, pages,
        image_url, wikipedia_url, website_url, goodreads_url,
        historical_context, literary_analysis, reception_impact, notable_quotes
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
        $11, $12, $13, $14, $15, $16, $17, $18, $19,
        $20, $21, $22, $23
      ) RETURNING *
    `;    const values = [
      name_ro, name_original, sanitizedCategoryId, description, description_en,
      short_desc, short_desc_en, genre, language, sanitizedYearWritten,
      sanitizedPublicationYear, publication_place, publisher, isbn, sanitizedPages,
      image_url, wikipedia_url, website_url, goodreads_url,
      historical_context, literary_analysis, reception_impact, notable_quotes
    ];

    const result = await pool.query(insertQuery, values);
    const newWork = result.rows[0];    // Insert authors if provided
    if (authors && authors.length > 0) {
      for (let i = 0; i < authors.length; i++) {
        const author = authors[i];
        if (author.person_id) {
          await pool.query(
            'INSERT INTO __work_author (work_id, author_id, role) VALUES ($1, $2, $3)',
            [newWork.id, author.person_id, author.role || 'Autor']
          );
        }
      }
    }

    console.log('✅ Work created successfully:', newWork.id);

    res.status(201).json({
      success: true,
      data: newWork,
      message: 'Work created successfully'
    });

  } catch (error) {
    console.error('❌ Error creating work:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// PUT /works/:id - Actualizare lucrare
router.put('/works/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name_ro,
      name_original,
      category_id,
      description,
      description_en,
      short_desc,
      short_desc_en,
      genre,
      language,
      year_written,
      publication_year,
      publication_place,
      publisher,
      isbn,
      pages,
      image_url,
      wikipedia_url,
      website_url,
      goodreads_url,
      historical_context,
      literary_analysis,
      reception_impact,
      notable_quotes,
      authors = []
    } = req.body;

    // Update work
    const updateQuery = `
      UPDATE __work SET
        name_ro = $1,
        name_original = $2,
        category_id = $3,
        description = $4,
        description_en = $5,
        short_desc = $6,
        short_desc_en = $7,
        genre = $8,
        language = $9,
        year_written = $10,
        publication_year = $11,
        publication_place = $12,
        publisher = $13,
        isbn = $14,
        pages = $15,
        image_url = $16,
        wikipedia_url = $17,
        website_url = $18,
        goodreads_url = $19,
        historical_context = $20,
        literary_analysis = $21,
        reception_impact = $22,
        notable_quotes = $23,
        updated_at = NOW()
      WHERE id = $24
      RETURNING *
    `;

    const values = [
      name_ro, name_original, category_id, description, description_en,
      short_desc, short_desc_en, genre, language, year_written,
      publication_year, publication_place, publisher, isbn, pages,
      image_url, wikipedia_url, website_url, goodreads_url,
      historical_context, literary_analysis, reception_impact, notable_quotes,
      id
    ];

    const result = await pool.query(updateQuery, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'Work not found' 
      });
    }    // Update authors
    if (authors && authors.length > 0) {
      // Remove existing authors
      await pool.query('DELETE FROM __work_author WHERE work_id = $1', [id]);
      
      // Insert new authors
      for (let i = 0; i < authors.length; i++) {
        const author = authors[i];
        if (author.person_id) {
          await pool.query(
            'INSERT INTO __work_author (work_id, author_id, role) VALUES ($1, $2, $3)',
            [id, author.person_id, author.role || 'Autor']
          );
        }
      }
    }

    console.log('✅ Work updated successfully:', id);

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Work updated successfully'
    });

  } catch (error) {
    console.error('❌ Error updating work:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// DELETE /works/:id - Ștergere lucrare
router.delete('/works/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Delete authors first (foreign key constraint)
    await pool.query('DELETE FROM __work_author WHERE work_id = $1', [id]);
    
    // Delete work
    const result = await pool.query('DELETE FROM __work WHERE id = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'Work not found' 
      });
    }

    res.json({ 
      success: true,
      message: 'Work deleted successfully' 
    });
  } catch (error) {
    console.error('❌ Error deleting work:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// TEMPORARY: Fix database column limits - REMOVE AFTER USE
router.get('/fix-db-columns', async (req, res) => {
  try {
    console.log('🔧 Starting database column fixes...');
    
    // Fix poster_url to TEXT for base64 images
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN poster_url TYPE TEXT;');
    console.log('✅ Fixed poster_url to TEXT');
    
    // Fix synopsis columns
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN synopsis TYPE TEXT;');
    console.log('✅ Fixed synopsis to TEXT');
    
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN synopsis_en TYPE TEXT;');
    console.log('✅ Fixed synopsis_en to TEXT');
    
    // Fix notes columns
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN program_notes TYPE TEXT;');
    console.log('✅ Fixed program_notes to TEXT');
    
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN internal_notes TYPE TEXT;');
    console.log('✅ Fixed internal_notes to TEXT');
    
    // Fix team/crew columns
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN team_members TYPE TEXT;');
    console.log('✅ Fixed team_members to TEXT');
    
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN crew TYPE TEXT;');
    console.log('✅ Fixed crew to TEXT');
    
    console.log('🎉 All database column fixes completed successfully!');
    
    res.json({ 
      success: true, 
      message: 'Database column limits fixed successfully! You can now save productions with long content.',
      fixedColumns: ['poster_url', 'synopsis', 'synopsis_en', 'program_notes', 'internal_notes', 'team_members', 'crew']
    });
  } catch (error) {
    console.error('❌ Error fixing database columns:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      message: 'Failed to fix database columns'
    });
  }
});

module.exports = router;
