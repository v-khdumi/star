const express = require('express');
const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const { authenticateToken, requireeditor } = require('../middleware/auth');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Optional authentication middleware for filtering
const optionalAuth = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (token) {
    // Try to authenticate, but don't fail if token is invalid
    try {
      const jwt = require('jsonwebtoken');
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;
    } catch (err) {
      // Token invalid, continue without user
      req.user = null;
    }
  }
  next();
};

// ============= IMAGE SERVING ENDPOINT =============

// Serve images by hash ID
router.get('/images/:imageId', async (req, res) => {
  try {
    const { imageId } = req.params;
    console.log('🖼️ Serving image:', imageId);

    // Validate imageId format (should be 32-character hash)
    if (!/^[a-f0-9]{32}$/i.test(imageId)) {
      console.log('❌ Invalid image ID format:', imageId);
      return res.status(400).json({ error: 'Invalid image ID format' });
    }

    // Define possible image extensions
    const extensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
    const uploadsDir = path.join(__dirname, '../../uploads');
    
    // Ensure uploads directory exists
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
      console.log('📁 Created uploads directory');
    }

    // Try to find the image file with different extensions
    let imagePath = null;
    for (const ext of extensions) {
      const testPath = path.join(uploadsDir, `${imageId}.${ext}`);
      if (fs.existsSync(testPath)) {
        imagePath = testPath;
        break;
      }
    }

    // If image not found, serve a placeholder
    if (!imagePath) {
      console.log('⚠️ Image not found, serving placeholder for:', imageId);
      
      // Return placeholder image path
      const placeholderPath = path.join(__dirname, '../public/images/profile-placeholder.jpg');
      
      if (fs.existsSync(placeholderPath)) {
        return res.sendFile(placeholderPath);
      } else {
        // If no placeholder exists, return a 1x1 transparent pixel
        const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
        res.set({
          'Content-Type': 'image/png',
          'Content-Length': pixel.length,
          'Cache-Control': 'public, max-age=86400' // Cache for 1 day
        });
        return res.send(pixel);
      }
    }

    // Serve the found image
    console.log('✅ Serving image from:', imagePath);
    
    // Set appropriate content type based on extension
    const ext = path.extname(imagePath).toLowerCase();
    const mimeTypes = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp'
    };
    
    const contentType = mimeTypes[ext] || 'image/jpeg';
    
    // Set caching headers
    res.set({
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=31536000', // Cache for 1 year
      'ETag': imageId
    });
    
    res.sendFile(imagePath);
    
  } catch (error) {
    console.error('❌ Error serving image:', error);
    res.status(500).json({ error: 'Failed to serve image' });
  }
});

// ============= PUBLIC ABOUT US PAGE =============

// Get about us content for public page
router.get('/about', async (req, res) => {
  try {
    console.log('📄 Getting public about us content');
    
    const result = await pool.query(`
      SELECT content, updated_at
      FROM about_content
      ORDER BY updated_at DESC
      LIMIT 1
    `);
    
    if (result.rows.length === 0) {
      // Return default content if none exists
      const defaultContent = `<div class="about-page">
  <h1>Direcția Patrimoniului Digital</h1>
  
  <p>Direcția Patrimoniu Digital din cadrul Ministerului Culturii administrează și dezvoltă infrastructura digitală națională pentru patrimoniul cultural românesc.</p>

  <h2>MISIUNE</h2>
  
  <p>Misiunea noastră este să digitalizeze, să conserve și să promoveze patrimoniul cultural al României prin tehnologii moderne, făcându-l accesibil tuturor cetățenilor și cercetătorilor din întreaga lume.</p>

  <p>Direcția coordonează:</p>
  <ul>
    <li>Digitalizarea patrimoniului cultural mobil și imobil</li>
    <li>Dezvoltarea bazelor de date naționale pentru patrimoniul cultural</li>
    <li>Implementarea standardelor internaționale de catalogare și conservare digitală</li>
    <li>Colaborarea cu instituții culturale pentru proiecte de digitalizare</li>
    <li>Este agregator național pentru Biblioteca digitală europeană EUROPEANA.</li>
  </ul>

  <h2>RESURSE DIGITALE</h2>
  
  <p>Direcția Patrimoniu Digital deține și administrează principalele resurse informaționale pe suport informatic pentru patrimoniul cultural românesc. Dintre acestea:</p>

  <h3>Patrimoniu mobil:</h3>
  <ul>
    <li>Baza națională de date a patrimoniului cultural mobil susceptibil de clasare (SI-PCN)</li>
    <li>Bunuri culturale mobile clasate în Patrimoniul Cultural Național</li>
    <li>Catalogul național colectiv al cărții vechi românești</li>
    <li>Catalogul incunabulelor</li>
  </ul>

  <h3>Patrimoniu imobil:</h3>
  <ul>
    <li>Monumente istorice din România</li>
    <li>Situri arheologice</li>
    <li>Monumente etnografice în muzeele în aer liber</li>
    <li>Lăcașuri de cult din România</li>
    <li>Repertoriul Arheologic Național (RAN)</li>
  </ul>

  <h3>Resurse de referinţă:</h3>
  <ul>
    <li>Baza de date a Muzeelor și Colecțiilor</li>
    <li>Baza de date a specialiștilor și experților în domeniile patrimoniului cultural național</li>
    <li>Bibliografia de referință a cărții vechi</li>
    <li>Tezaure de termeni</li>
    <li>Rapoarte de cercetare arheologică (1983-2017)</li>
    <li>Repertoriul teatral din România (1944-prezent)</li>
  </ul>

  <h3>Fonduri documentare:</h3>
  <ul>
    <li>Arhiva digitală a manuscriselor, fotografiilor istorice și cărții vechi</li>
    <li>Arhiva digitală de imagini a patrimoniului cultural național</li>
    <li>Fișierul central al patrimoniului cultural mobil și fototeca</li>
    <li>Arhiva dosarelor de bunuri culturale clasate</li>
  </ul>
</div>`;
      
      return res.json({
        success: true,
        content: defaultContent,
        lastUpdated: null
      });
    }
    
    res.json({
      success: true,
      content: result.rows[0].content,
      lastUpdated: result.rows[0].updated_at
    });
  } catch (error) {
    console.error('❌ Error fetching public about content:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch about content'
    });
  }
});

// TEMPORARY: Fix database column limits - REMOVE AFTER USE
router.get('/fix-db-columns', async (req, res) => {
  try {
    console.log('🔧 Starting database column fixes...');
    
    // Fix poster_url to TEXT for base64 images
    await pool.query('ALTER TABLE performing_arts.__production ALTER COLUMN poster_url TYPE TEXT;');
    console.log('✅ Fixed poster_url to TEXT');
    
    // Fix synopsis columns
    await pool.query('ALTER TABLE performing_arts.__production ALTER COLUMN synopsis TYPE TEXT;');
    console.log('✅ Fixed synopsis to TEXT');
    
    await pool.query('ALTER TABLE performing_arts.__production ALTER COLUMN synopsis_en TYPE TEXT;');
    console.log('✅ Fixed synopsis_en to TEXT');
    
    // Fix notes columns
    await pool.query('ALTER TABLE performing_arts.__production ALTER COLUMN program_notes TYPE TEXT;');
    console.log('✅ Fixed program_notes to TEXT');
    
    await pool.query('ALTER TABLE performing_arts.__production ALTER COLUMN internal_notes TYPE TEXT;');
    console.log('✅ Fixed internal_notes to TEXT');
    
    // Fix team/crew columns
    await pool.query('ALTER TABLE performing_arts.__production ALTER COLUMN team_members TYPE TEXT;');
    console.log('✅ Fixed team_members to TEXT');
    
    await pool.query('ALTER TABLE performing_arts.__production ALTER COLUMN crew TYPE TEXT;');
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
router.get('/productions', optionalAuth, async (req, res) => {
  try {
    console.log('🎭 Productions endpoint called with ALL params:', req.query);
    console.log('🔍 Individual filter params:', {
      search: req.query.search,
      genre: req.query.genre,
      type: req.query.type, 
      city: req.query.city,
      year: req.query.year,
      institution: req.query.institution,
      institution_id: req.query.institution_id
    });
    
    const { 
      page = 1, 
      limit = 1000, 
      search, 
      institution_id,
      // Additional filter parameters
      genre,
      type,
      city,
      year,
      institution, 
      sort = 'id',
      order = 'desc' 
    } = req.query;

    const offset = (page - 1) * limit;
    
    // Check if user is editor and needs institution filtering
    const isEditor = req.user && (req.user.role === 'editor' || req.user.role === 'Editor');
    const userInstitutionId = req.user?.institution_id;    let query = `
      SELECT p.*, 
             i.name as institution_name, 
             i.city as institution_city,
             i.county as institution_county,
             w.name_ro as work_title,
             pg.name as genre_name, 
             pt.name as type_name,
             i.city as city,
             p.production_type as type,
             COALESCE(pt.name, p.production_type) as production_type_display,
             h.name as hall_name,
             h.name_en as hall_name_en
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      LEFT JOIN __work w ON p.work_id = w.id
      LEFT JOIN __production_genre pg ON p.genre_id = pg.id      LEFT JOIN __production_type pt ON p.type_id = pt.id
      LEFT JOIN __hall h ON (h.institution_id = p.institution_id AND h.name = p.premiere_hall)
      WHERE 1=1
    `;
    
    const params = [];
    let paramIndex = 1;
    
    // Add institution filter for editors
    if (isEditor && userInstitutionId) {
      query += ` AND p.institution_id = $${paramIndex}`;
      params.push(userInstitutionId);
      paramIndex++;
    }    // Add search filter with diacritics normalization
    if (search || req.query.normalizedSearch) {
      const searchTerm = search || '';
        const normalizedSearchTerm = req.query.normalizedSearch || '';      // First handle the regular search
      query += ` AND (
        p.title ILIKE $${paramIndex} 
        OR p.title_ro ILIKE $${paramIndex}
        OR p.title_en ILIKE $${paramIndex}
        OR w.name_ro ILIKE $${paramIndex}
        OR w.name_original ILIKE $${paramIndex}
        OR i.name ILIKE $${paramIndex}
        OR CAST(p.id AS TEXT) ILIKE $${paramIndex}`;
      
      params.push(`%${searchTerm}%`);
      paramIndex++;

      // Add normalized search if provided (for matching without diacritics)
      if (normalizedSearchTerm) {
        query += ` OR 
          normalize_text(p.title) ILIKE $${paramIndex}
          OR normalize_text(p.title_ro) ILIKE $${paramIndex}
          OR normalize_text(p.title_en) ILIKE $${paramIndex}
          OR normalize_text(w.name_ro) ILIKE $${paramIndex}
          OR normalize_text(w.name_original) ILIKE $${paramIndex}
          OR normalize_text(i.name) ILIKE $${paramIndex}
        `;
        params.push(`%${normalizedSearchTerm.toLowerCase()}%`);
        paramIndex++;
      }
      
      query += `)`;
    }

    // Add genre filter
    if (genre) {
      query += ` AND (p.genre ILIKE $${paramIndex} OR pg.name ILIKE $${paramIndex})`;
      params.push(`%${genre}%`);
      paramIndex++;
    }

    // Add type filter
    if (type) {
      query += ` AND (p.production_type ILIKE $${paramIndex} OR pt.name ILIKE $${paramIndex})`;
      params.push(`%${type}%`);
      paramIndex++;
    }

    // Add city filter
    if (city) {
      query += ` AND (p.venue ILIKE $${paramIndex} OR i.city ILIKE $${paramIndex})`;
      params.push(`%${city}%`);
      paramIndex++;
    }

    // Add year filter
    if (year) {
      query += ` AND EXTRACT(YEAR FROM TO_DATE(p.premiere_date, 'YYYY-MM-DD')) = $${paramIndex}`;
      params.push(year);
      paramIndex++;
    }    // Add institution name filter (in addition to institution_id)
    if (institution) {
      query += ` AND i.name ILIKE $${paramIndex}`;
      params.push(`%${institution}%`);
      paramIndex++;
    }

    // Add institution_id filter (if not already filtered for editors)
    if (institution_id && !(isEditor && userInstitutionId)) {
      query += ` AND p.institution_id = $${paramIndex}`;
      params.push(institution_id);
      paramIndex++;    }// Add sorting
    const validSorts = ['premiere_date', 'title', 'premiere_year', 'id'];
    const validOrders = ['asc', 'desc'];
    
    if (validSorts.includes(sort) && validOrders.includes(order)) {
      query += ` ORDER BY p.${sort} ${order.toUpperCase()}`;
    } else if (sort === 'premiereAsc') {
      // Chronological sorting by premiere date (ascending)
      query += ` ORDER BY p.premiere_date ASC NULLS LAST, p.premiere_year ASC NULLS LAST, p.year ASC NULLS LAST`;
    } else if (sort === 'titleAsc') {
      query += ` ORDER BY p.title ASC`;
    } else if (sort === 'titleDesc') {
      query += ` ORDER BY p.title DESC`;    } else if (sort === 'recentlyAdded') {
      // Sort by ID DESC for recently added - higher IDs are more recent
      query += ` ORDER BY p.id DESC`;
    } else {
      query += ` ORDER BY p.id DESC`;
    }

    // Add pagination
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);    // Get total count
    let countQuery = `
      SELECT COUNT(*) 
      FROM __production p
      LEFT JOIN __work w ON p.work_id = w.id
      LEFT JOIN __institution i ON p.institution_id = i.id
      LEFT JOIN __production_genre pg ON p.genre_id = pg.id
      LEFT JOIN __production_type pt ON p.type_id = pt.id
      WHERE 1=1
    `;
    
    const countParams = [];
    let countParamIndex = 1;

    // Add institution filter for editors
    if (isEditor && userInstitutionId) {
      countQuery += ` AND p.institution_id = $${countParamIndex}`;
      countParams.push(userInstitutionId);
      countParamIndex++;
    }

    // Add search filter with diacritics normalization for count query
    if (search || req.query.normalizedSearch) {
      const searchTerm = search || '';
      const normalizedSearchTerm = req.query.normalizedSearch || '';

      countQuery += ` AND (
        p.title ILIKE $${countParamIndex} 
        OR w.name_ro ILIKE $${countParamIndex}
        OR w.name_original ILIKE $${countParamIndex}`;
      
      countParams.push(`%${searchTerm}%`);
      countParamIndex++;

      // Add normalized search if provided (for matching without diacritics)
      if (normalizedSearchTerm) {
        countQuery += ` OR 
          normalize_text(p.title) ILIKE $${countParamIndex}
          OR normalize_text(w.name_ro) ILIKE $${countParamIndex}
          OR normalize_text(w.name_original) ILIKE $${countParamIndex}
        `;
        countParams.push(`%${normalizedSearchTerm.toLowerCase()}%`);
        countParamIndex++;
      }
      
      countQuery += `)`;
    }

    // Add genre filter to count query
    if (genre) {
      countQuery += ` AND (p.genre ILIKE $${countParamIndex} OR pg.name ILIKE $${countParamIndex})`;
      countParams.push(`%${genre}%`);
      countParamIndex++;
    }

    // Add type filter to count query
    if (type) {
      countQuery += ` AND (p.production_type ILIKE $${countParamIndex} OR pt.name ILIKE $${countParamIndex})`;
      countParams.push(`%${type}%`);
      countParamIndex++;
    }

    // Add city filter to count query
    if (city) {
      countQuery += ` AND (p.venue ILIKE $${countParamIndex} OR i.city ILIKE $${countParamIndex})`;
      countParams.push(`%${city}%`);
      countParamIndex++;
    }

    // Add year filter to count query
    if (year) {
      countQuery += ` AND EXTRACT(YEAR FROM TO_DATE(p.premiere_date, 'YYYY-MM-DD')) = $${countParamIndex}`;
      countParams.push(year);
      countParamIndex++;
    }    // Add institution name filter to count query
    if (institution) {
      countQuery += ` AND i.name ILIKE $${countParamIndex}`;
      countParams.push(`%${institution}%`);
      countParamIndex++;
    }

    // Add institution_id filter to count query (if not already filtered for editors)
    if (institution_id && !(isEditor && userInstitutionId)) {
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
      }    });  } catch (error) {
    console.error('Productions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get individual production by ID
router.get('/productions/:id', async (req, res) => {  try {
    const { id } = req.params;const result = await pool.query(`
      SELECT 
        p.*,
        i.name as institution_name,
        i.city as institution_city,
        i.county as institution_county,
        h.name as hall_name,
        h.name_en as hall_name_en,
        l.name as language_name,
        g.name as genre_name,
        pt.name as production_type_name,
        (SELECT COUNT(*) FROM __performance perf WHERE perf.production_id = p.id) as performance_count
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      LEFT JOIN __hall h ON (h.institution_id = p.institution_id AND h.name = p.premiere_hall)
      LEFT JOIN __language l ON p.language_id = l.id
      LEFT JOIN __production_genre g ON p.genre_id = g.id
      LEFT JOIN __production_type pt ON p.type_id = pt.id
      WHERE p.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Production not found' });
    }    const production = result.rows[0];

    res.json(production);
  } catch (error) {
    console.error('Error getting production:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ============= VOCABULARY REQUEST ENDPOINT =============

// Submit vocabulary request - handles both admin direct addition and editor approval workflow
router.post('/vocabulary-request', authenticateToken, requireeditor, async (req, res) => {
  try {
    console.log('📝 Vocabulary request received:', req.body);
    console.log('👤 User role:', req.user?.role);
    console.log('👤 User ID:', req.user?.id);    // Note: vocabulary_requests table already exists with different structure
    // Using existing columns: category, value, display_name, etc.
    
    // Ensure admin_notifications table exists 
    await pool.query(`
      CREATE TABLE IF NOT EXISTS admin_notifications (
        id SERIAL PRIMARY KEY,
        type VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT,
        related_entity_type VARCHAR(50),
        related_entity_id INTEGER,
        status VARCHAR(20) DEFAULT 'unread',
        created_by UUID REFERENCES __users(id),
        read_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);    const { entity_type, request_type, requested_value, description } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Validate required fields
    if (!entity_type || !request_type || !requested_value?.trim()) {
      console.log('❌ Validation failed - missing required fields');
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: entity_type, request_type, requested_value'
      });
    }    // Check for admin roles (case insensitive)
    const adminRoles = ['Administrator', 'admin', 'Admin', 'ADMIN', 'administrator', 'ADMINISTRATOR'];
    const isAdmin = adminRoles.includes(userRole);
    
    // Calculate category
    const category = `${entity_type}_${request_type}`;
    
    // Check if the request already exists using existing table structure
    const existingRequest = await pool.query(`
      SELECT id, status FROM vocabulary_requests
      WHERE category = $1 AND value ILIKE $2
    `, [category, requested_value.trim()]);

    if (existingRequest.rows.length > 0) {
      const existing = existingRequest.rows[0];
      let message = 'Acest element există deja';
      
      if (existing.status === 'pending') {
        message = 'Acest element este deja în așteptarea aprobării';
      } else if (existing.status === 'approved') {
        message = 'Acest element a fost deja aprobat și este disponibil';
      } else if (existing.status === 'rejected') {
        message = 'Acest element a fost respins anterior';
      }

      return res.status(409).json({
        success: false,
        error: message,
        existing_request_id: existing.id
      });
    }

    if (isAdmin) {      // ADMIN FLOW: Add directly to the appropriate vocabulary table
      console.log('🔧 Admin adding vocabulary directly...');
      
      const client = await pool.connect();
      try {
        await client.query('BEGIN');        // Insert into vocabulary_requests table for tracking (with approved status)
        // Using existing table structure: category, value, display_name
        const requestResult = await client.query(`
          INSERT INTO vocabulary_requests 
          (category, value, display_name, description, requested_by, status, approved_at, reviewed_by, entity_type, request_type, requested_value)
          VALUES ($1, $2, $3, $4, $5, 'approved', NOW(), $6, $7, $8, $9)
          RETURNING id        `, [
          category, // category
          requested_value.trim(), // value
          requested_value.trim(), // display_name
          description?.trim() || '', // description
          userId, // requested_by
          userId, // reviewed_by (admin reviews own request)
          entity_type, // entity_type
          request_type, // request_type
          requested_value.trim() // requested_value
        ]);

        console.log('✅ Admin vocabulary request created with ID:', requestResult.rows[0].id);

        await client.query('COMMIT');
        
        console.log('✅ Admin successfully added vocabulary item directly');
        
        return res.json({
          success: true,
          message: `${requested_value} a fost adăugat cu succes în vocabular.`,
          request_id: requestResult.rows[0].id,
          status: 'approved',
          added_directly: true
        });
        
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
      
    } else {      // EDITOR FLOW: Create request for admin approval
      console.log('📋 Editor creating vocabulary request for approval...');
      
      const requestResult = await pool.query(`
        INSERT INTO vocabulary_requests 
        (category, value, display_name, description, requested_by, status, entity_type, request_type, requested_value)
        VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7, $8)
        RETURNING id      `, [
        category, // category
        requested_value.trim(), // value
        requested_value.trim(), // display_name
        description?.trim() || '', // description
        userId, // requested_by
        entity_type, // entity_type
        request_type, // request_type
        requested_value.trim() // requested_value
      ]);

      const requestId = requestResult.rows[0].id;
      console.log('✅ Editor vocabulary request created with ID:', requestId);

      // Create notification for admins
      try {
        await pool.query(`
          INSERT INTO admin_notifications 
          (type, title, message, related_entity_type, related_entity_id, created_by, status)
          VALUES ($1, $2, $3, $4, $5, $6, 'unread')
        `, [
          'vocabulary_request',
          'Cerere vocabular nou',
          `${req.user.first_name || req.user.email} a solicitat adăugarea: "${requested_value}" pentru ${entity_type}/${request_type}`,
          'vocabulary_request',
          requestId,
          userId
        ]);
        console.log('✅ Admin notification created for vocabulary request');
      } catch (notificationError) {
        console.log('⚠️ Could not create admin notification:', notificationError.message);
        // Don't fail the request if notification fails
      }

      return res.json({
        success: true,
        message: `Cererea pentru "${requested_value}" a fost trimisă către administrator pentru aprobare.`,
        request_id: requestId,
        status: 'pending'
      });
    }

  } catch (error) {
    console.error('❌ Error processing vocabulary request:', error);
    res.status(500).json({
      success: false,
      error: 'Eroare la procesarea cererii de vocabular'
    });
  }
});

// ============= PRODUCTIONS API =============

// Create Production API
router.post('/productions', authenticateToken, requireeditor, async (req, res) => {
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
    }    console.log('✅ Validation passed');

    // Check for duplicates unless forceDuplicateCreation is true
    if (!formData.forceDuplicateCreation) {
      console.log('🔍 Checking for production duplicates...');
      
      // Build duplicate detection query
      let duplicateQuery = `
        SELECT id, title, premiere_date, institution_id, director,
               i.name as institution_name
        FROM __production p
        LEFT JOIN __institution i ON p.institution_id = i.id
        WHERE 1=1
      `;
      const duplicateParams = [];
      let paramIndex = 1;
      
      // Check for exact title match (case insensitive)
      if (mappedData.title) {
        duplicateQuery += ` AND LOWER(p.title) = LOWER($${paramIndex})`;
        duplicateParams.push(mappedData.title);
        paramIndex++;
      }
      
      // Check for same premiere date if provided
      if (mappedData.premiere_date) {
        duplicateQuery += ` AND p.premiere_date = $${paramIndex}`;
        duplicateParams.push(mappedData.premiere_date);
        paramIndex++;
      }
      
      // Check for same institution if provided
      if (mappedData.institution_id) {
        duplicateQuery += ` AND p.institution_id = $${paramIndex}`;
        duplicateParams.push(mappedData.institution_id);
        paramIndex++;
      }
      
      duplicateQuery += ` LIMIT 5`; // Limit potential duplicates
      
      const duplicateResult = await pool.query(duplicateQuery, duplicateParams);
      
      if (duplicateResult.rows.length > 0) {
        console.log('⚠️ Potential duplicates found:', duplicateResult.rows.length);
        
        // Calculate similarity scores and prepare response
        const duplicates = duplicateResult.rows.map(duplicate => {
          let score = 0;
          let reasons = [];
          
          // Title match (already filtered by exact match)
          score += 40;
          reasons.push('Titlu identic');
          
          // Premiere date match
          if (duplicate.premiere_date && mappedData.premiere_date && 
              duplicate.premiere_date === mappedData.premiere_date) {
            score += 30;
            reasons.push('Dată premieră identică');
          }
          
          // Institution match
          if (duplicate.institution_id && mappedData.institution_id && 
              duplicate.institution_id.toString() === mappedData.institution_id.toString()) {
            score += 20;
            reasons.push('Instituție identică');
          }
          
          // Director match (if provided)
          if (duplicate.director && mappedData.director && 
              duplicate.director.toLowerCase().includes(mappedData.director.toLowerCase())) {
            score += 10;
            reasons.push('Regizor similar');
          }
          
          return {
            id: duplicate.id,
            title: duplicate.title,
            premiere_date: duplicate.premiere_date,
            institution_name: duplicate.institution_name,
            director: duplicate.director,
            similarity_score: score,
            reasons: reasons
          };
        });
        
        // Filter out low-score matches (below 50% similarity)
        const significantDuplicates = duplicates.filter(d => d.similarity_score >= 50);
        
        if (significantDuplicates.length > 0) {
          console.log('🚫 Significant duplicates detected, returning 409');
          
          // Prepare duplicate warning response
          const duplicateResponse = {
            message: `S-au găsit ${significantDuplicates.length} spectacol(e) similar(e) în baza de date. Verifică dacă nu cumva acestea există deja.`,
            duplicates: significantDuplicates,
            suggestion: significantDuplicates.length === 1 
              ? 'Recomandăm să verifici spectacolul existent înainte de a adăuga unul nou.'
              : 'Recomandăm să verifici spectacolele existente înainte de a adăuga unul nou.',
            similarity_threshold: 50,
            detected_matches: significantDuplicates.length
          };
          
          return res.status(409).json({
            success: false,
            error: 'Duplicate production detected',
            duplicate_warning: duplicateResponse,
            ...duplicateResponse
          });
        }
      }
      
      console.log('✅ No significant duplicates found, proceeding with creation');
    } else {
      console.log('⚠️ Duplicate creation forced by user, skipping duplicate check');
    }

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
        program_notes, internal_notes, team_members, created_by, bibliography
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 
        $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, 
        $29, $30, $31, $32, $33, $34, $35, $36, $37, $38, $39, $40, $41,
        $42, $43, $44, $45, $46, $47, $48, $49, $50, $51, $52, $53, $54,
        $55, $56, $57, $58, $59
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
      mappedData.production_type,      mappedData.closing_date,
      mappedData.program_notes,
      mappedData.internal_notes,
      mappedData.team_members,
      mappedData.created_by,
      mappedData.bibliography
    ];console.log('🎭 Executing production insert with', values.length, 'parameters for', 58, 'columns');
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
    const existingProduction = checkResult.rows[0]; // Get existing production data
    
    const transformedData = {
      title: formData.title || formData.title_ro || existingProduction.title,
      title_ro: formData.title_ro || formData.title || existingProduction.title_ro,
      title_en: formData.title_en || existingProduction.title_en || '',
      name_original: formData.original_title || formData.originalTitle || formData.name_original || existingProduction.name_original || '',      premiere_date: formData.premiere_date || formData.premiereDate || existingProduction.premiere_date,
      end_date: formData.closing_date || formData.endDate || formData.end_date || existingProduction.end_date,
      hours: formData.hours || formData.durationHours || existingProduction.hours,
      minutes: formData.minutes || formData.durationMinutes || existingProduction.minutes,
      duration: formData.duration || existingProduction.duration,
      acts: formData.acts || existingProduction.acts,
      institution_id: formData.institution_id || existingProduction.institution_id,
      type_id: formData.type_id || existingProduction.type_id,
      genre_id: formData.genre_id || existingProduction.genre_id,
      category_id: formData.category_id || existingProduction.category_id || 1,
      description: formData.synopsis || formData.description || existingProduction.description || '',
      description_en: formData.synopsis_en || formData.description_en || existingProduction.description_en || '',
      notes: formData.program_notes || formData.notes || existingProduction.notes || '',
      notes_en: formData.notes_en || existingProduction.notes_en || '',
      venue: formData.venue || formData.premiere_venue || existingProduction.venue || '',
      country: formData.country || existingProduction.country || 'România',
      language_id: formData.language_id || existingProduction.language_id || 4,      director: formData.director || existingProduction.director || '',
      production_cast: JSON.stringify({
        cast: formData.cast || '',
        crew: formData.crew || '',
        team_members: formData.team_members || ''
      }),
      image_url: formData.poster_url || formData.image_url || existingProduction.image_url || '',
      wikipedia_url: formData.wikipedia_url || existingProduction.wikipedia_url || '',
      imdb_url: formData.imdb_url || existingProduction.imdb_url || '',
      trailer_url: formData.trailer_url || existingProduction.trailer_url || '',
      official_site: formData.website || formData.official_site || existingProduction.official_site || '',
      awards: formData.awards || existingProduction.awards || '',
      budget: formData.budget || existingProduction.budget,
      box_office: formData.box_office || existingProduction.box_office
    };    const query = `
      UPDATE __production SET
        title = $1, title_ro = $2, title_en = $3, name_original = $4, 
        premiere_date = $5, end_date = $6, hours = $7, minutes = $8, 
        duration = $9, acts = $10, institution_id = $11, type_id = $12, 
        genre_id = $13, category_id = $14, description = $15, description_en = $16, 
        notes = $17, notes_en = $18, venue = $19, country = $20, 
        language_id = $21, director = $22, production_cast = $23, image_url = $24, 
        wikipedia_url = $25, imdb_url = $26, trailer_url = $27, official_site = $28, 
        awards = $29, budget = $30, box_office = $31, bibliography = $32, last_edit_date = NOW()
      WHERE id = $33
      RETURNING *
    `;    const values = [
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
      transformedData.box_office, formData.bibliography, id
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
router.get('/institutions', optionalAuth, async (req, res) => {
  try {
    // Apply editor filtering if user is authenticated as editor
    const isEditor = req.user && (req.user.role === 'editor' || req.user.role === 'Editor');
    const userInstitutionId = req.user?.institution_id;
    
    console.log('🏛️ Institutions endpoint accessed:', {
      hasUser: !!req.user,
      userRole: req.user?.role,
      isEditor,
      userInstitutionId,
      willApplyRestriction: isEditor && userInstitutionId
    });
    
    const { 
      page = 1, 
      limit = 1000, 
      search, 
      sort = 'id',
      order = 'desc',
      institution_id // Support for filtering by institution_id 
    } = req.query;

    // Convert limit to number to ensure proper handling of large values
    const limitNum = parseInt(limit);
    const offset = (page - 1) * limitNum;
    
    let query = `
      SELECT i.*, 
             it.name as type_name,
             it.name as type,
             'România' as country
      FROM __institution i 
      LEFT JOIN __institution_type it ON i.type_id = it.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;    // Add search filter with diacritics normalization
    if (search || req.query.normalizedSearch) {
      const searchTerm = search || '';
      const normalizedSearchTerm = req.query.normalizedSearch || '';

      // First handle the regular search
      query += ` AND (
        i.name ILIKE $${paramIndex} 
        OR i.description ILIKE $${paramIndex}
        OR i.city ILIKE $${paramIndex}`;
      
      params.push(`%${searchTerm}%`);
      paramIndex++;

      // Add normalized search if provided (for matching without diacritics)
      if (normalizedSearchTerm) {
        query += ` OR 
          normalize_text(i.name) ILIKE $${paramIndex}
          OR normalize_text(i.description) ILIKE $${paramIndex}
          OR normalize_text(i.city) ILIKE $${paramIndex}
        `;
        params.push(`%${normalizedSearchTerm.toLowerCase()}%`);
        paramIndex++;
      }      
      query += `)`;
    }

    // Apply editor filtering - only show their institution
    if (isEditor && userInstitutionId) {
      console.log('🔒 Applying editor restriction for institution:', userInstitutionId);
      query += ` AND i.id = $${paramIndex}`;
      params.push(userInstitutionId);
      paramIndex++;
    }
      // Apply institution_id filter if provided
    if (institution_id && (!isEditor || institution_id === userInstitutionId)) {
      query += ` AND i.id = $${paramIndex}`;
      params.push(institution_id);
      paramIndex++;
    }

    const validSorts = ['name', 'city', 'id'];
    const validOrders = ['asc', 'desc'];
    
    if (validSorts.includes(sort) && validOrders.includes(order)) {
      query += ` ORDER BY i.${sort} ${order.toUpperCase()}`;
    } else {
      query += ` ORDER BY i.name ASC`;
    }

    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    // Use limitNum instead of raw limit
    params.push(limitNum, offset);
      // Log query details for debugging    // Log query details for debugging
    console.log(`📊 Institutions query with params:`, params);

    const result = await pool.query(query, params);

    // Get total count
    let countQuery = `SELECT COUNT(*) FROM __institution i WHERE 1=1`;
    const countParams = [];    // Add search filter with diacritics normalization for count query
    if (search || req.query.normalizedSearch) {
      const searchTerm = search || '';
      const normalizedSearchTerm = req.query.normalizedSearch || '';

      countQuery += ` AND (
        i.name ILIKE $1 
        OR i.description ILIKE $1
        OR i.city ILIKE $1`;
      
      countParams.push(`%${searchTerm}%`);

      // Add normalized search if provided (for matching without diacritics)
      if (normalizedSearchTerm) {
        countQuery += ` OR 
          normalize_text(i.name) ILIKE $2
          OR normalize_text(i.description) ILIKE $2
          OR normalize_text(i.city) ILIKE $2
        `;
        countParams.push(`%${normalizedSearchTerm.toLowerCase()}%`);
      }      
      countQuery += `)`;
    }

    // Apply editor filtering to count query as well
    let countParamIndex = countParams.length + 1;
    if (isEditor && userInstitutionId) {
      countQuery += ` AND i.id = $${countParamIndex}`;
      countParams.push(userInstitutionId);
      countParamIndex++;
    }
    
    // Apply institution_id filter to count query if provided
    if (institution_id && (!isEditor || institution_id === userInstitutionId)) {
      countQuery += ` AND i.id = $${countParamIndex}`;
      countParams.push(institution_id);
      countParamIndex++;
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

// Get individual institution by ID
router.get('/institutions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🏛️ Getting institution by ID:', id);    const result = await pool.query(`
      SELECT * FROM __institution WHERE id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Institution not found' });
    }

    const institution = result.rows[0];
    console.log('✅ Institution found:', institution.name);

    res.json(institution);
  } catch (error) {
    console.error('Error getting institution:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get filter options for institutions
router.get('/filter-options/institutions', async (req, res) => {
  try {
    console.log('🔍 Getting institution filter options...');
    
    // Get cities from institutions
    const citiesQuery = `
      SELECT DISTINCT city 
      FROM __institution 
      WHERE city IS NOT NULL AND city != '' 
      ORDER BY city
    `;
    const citiesResult = await pool.query(citiesQuery);
    let cities = citiesResult.rows.map(row => row.city);
    
    // Add common Romanian cities if list is empty
    if (cities.length === 0) {
      cities = ['București', 'Cluj-Napoca', 'Iași', 'Timișoara', 'Constanța', 'Craiova', 'Brașov', 'Galați'];
    }
    
    // Get institution types dynamically from existing institutions
    // Try multiple approaches to get type data
    let types = [];
    
    // First try: get from type field directly if it exists
    try {
      const typesDirectQuery = `
        SELECT DISTINCT type 
        FROM __institution 
        WHERE type IS NOT NULL AND type != '' 
        ORDER BY type
      `;
      const typesDirectResult = await pool.query(typesDirectQuery);
      if (typesDirectResult.rows.length > 0) {
        types = typesDirectResult.rows.map(row => row.type);
        console.log('✅ Got types from type field:', types.length);
      }
    } catch (error) {
      console.log('⚠️ Type field query failed, trying type_id approach:', error.message);
    }
    
    // Second try: get from type_id joined with institution_type table
    if (types.length === 0) {
      try {
        const typesJoinQuery = `
          SELECT DISTINCT it.name 
          FROM __institution i
          JOIN __institution_type it ON i.type_id = it.id
          WHERE it.name IS NOT NULL AND it.name != ''
          ORDER BY it.name
        `;
        const typesJoinResult = await pool.query(typesJoinQuery);
        if (typesJoinResult.rows.length > 0) {
          types = typesJoinResult.rows.map(row => row.name);
          console.log('✅ Got types from institution_type table:', types.length);
        }
      } catch (error) {
        console.log('⚠️ Institution_type join query failed:', error.message);
      }
    }
    
    // Fallback to default types if nothing found
    if (types.length === 0) {
      types = ['Teatru', 'Operă', 'Filarmonică', 'Universitate', 'Școală', 'Conservator', 'Centru Cultural', 'Muzeu', 'Altele'];
      console.log('⚠️ Using fallback types:', types.length);
    }    // Get ALL countries from database without any restrictions
    let countries = [];
    
    // First try to get countries actually used by institutions
    try {
      const countriesFromInstitutionsQuery = `
        SELECT DISTINCT c.name 
        FROM __institution i
        LEFT JOIN __country c ON i.country_id = c.id
        WHERE c.name IS NOT NULL AND c.name != ''
        UNION
        SELECT DISTINCT county as name
        FROM __institution 
        WHERE county IS NOT NULL AND county != ''
        UNION
        SELECT DISTINCT city as name
        FROM __institution 
        WHERE city IS NOT NULL AND city != '' AND city LIKE '%ia' OR city LIKE '%land' OR city LIKE '%stan'
        ORDER BY name
      `;
      const countriesFromInstitutionsResult = await pool.query(countriesFromInstitutionsQuery);
      const institutionCountries = countriesFromInstitutionsResult.rows.map(row => row.name);
      
      // Get ALL countries from __country table
      const allCountriesQuery = `
        SELECT DISTINCT name 
        FROM __country 
        WHERE name IS NOT NULL AND name != ''
        ORDER BY name
      `;
      const allCountriesResult = await pool.query(allCountriesQuery);
      const allDbCountries = allCountriesResult.rows.map(row => row.name);
      
      // Combine both sources
      countries = [...new Set([...institutionCountries, ...allDbCountries])].sort();
      console.log('✅ Got ALL countries from database (institutions + countries table):', countries.length);
    } catch (error) {
      console.log('⚠️ Countries query failed, using fallback:', error.message);
      // Fallback with comprehensive list
      countries = ['România', 'Germania', 'Franța', 'Italia', 'Austria', 'Ungaria', 'Bulgaria', 'Serbia', 'Marea Britanie', 'SUA', 'Spania', 'Rusia', 'Polonia', 'Cehia', 'Slovacia', 'Croația', 'Slovenia', 'Grecia', 'Turcia', 'Portugalia', 'Olanda', 'Belgia', 'Danemarca', 'Suedia', 'Norvegia', 'Finlanda', 'Elveția', 'Canada', 'Australia', 'Japonia', 'China', 'India', 'Brazilia', 'Argentina', 'Mexic', 'Chile', 'Peru', 'Columbia', 'Venezuela', 'Ecuador', 'Uruguay', 'Bolivia', 'Paraguay', 'Guyana', 'Suriname', 'Republica Moldova', 'Ucraina', 'Belarus', 'Lituania', 'Letonia', 'Estonia'];
    }
    
    console.log('✅ Institution filter options:', {
      cities: cities.length,
      types: types.length,
      countries: countries.length
    });
    
    res.json({
      success: true,
      data: {
        cities,
        types,
        countries
      }
    });
  } catch (error) {
    console.error('❌ Error getting institution filter options:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get institution filter options'
    });
  }
});

// Create Institution API
router.post('/institutions', authenticateToken, async (req, res) => {  try {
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
      achievements,
      is_public, // Add support for public/private status
      forceDuplicateCreation // Flag to force creation despite duplicates
    } = req.body;

    // Validate required fields
    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Institution name is required'
      });
    }

    // Check for duplicates unless forceDuplicateCreation is true
    if (!forceDuplicateCreation) {
      console.log('🔍 Checking for institution duplicates...');
      
      // Build duplicate detection query
      let duplicateQuery = `
        SELECT i.id, i.name, i.name_en, i.city, i.county, i.address, 
               i.email, i.telephone, i.founded_year,
               it.name as type_name
        FROM __institution i
        LEFT JOIN __institution_type it ON i.type_id = it.id
        WHERE 1=1
      `;
      const queryParams = [];
      let paramIndex = 1;

      // Check for exact name match
      if (name) {
        duplicateQuery += ` AND LOWER(i.name) = LOWER($${paramIndex})`;
        queryParams.push(name.trim());
        paramIndex++;
      }

      const duplicateResult = await pool.query(duplicateQuery, queryParams);
      
      if (duplicateResult.rows.length > 0) {
        // Calculate similarity scores and build detailed duplicate information
        const duplicates = duplicateResult.rows.map(duplicate => {
          let score = 0;
          let reasons = [];

          // Exact name match (high score)
          if (duplicate.name && name && 
              duplicate.name.toLowerCase() === name.toLowerCase()) {
            score += 40;
            reasons.push('Nume identic');
          }

          // English name match
          if (duplicate.name_en && name_en && 
              duplicate.name_en.toLowerCase() === name_en.toLowerCase()) {
            score += 30;
            reasons.push('Nume în engleză identic');
          }

          // City match
          if (duplicate.city && city && 
              duplicate.city.toLowerCase() === city.toLowerCase()) {
            score += 15;
            reasons.push(`Același oraș (${duplicate.city})`);
          }

          // Address match
          if (duplicate.address && address && 
              duplicate.address.toLowerCase().includes(address.toLowerCase())) {
            score += 15;
            reasons.push('Adresă similară');
          }

          // Email match
          if (duplicate.email && email && 
              duplicate.email.toLowerCase() === email.toLowerCase()) {
            score += 20;
            reasons.push('Email identic');
          }

          return {
            id: duplicate.id,
            name: duplicate.name,
            nameEn: duplicate.name_en,
            city: duplicate.city,
            county: duplicate.county,
            address: duplicate.address,
            email: duplicate.email,
            foundedYear: duplicate.founded_year,
            type: duplicate.type_name,
            score,
            reasons
          };
        }).filter(d => d.score >= 40); // Only show high-confidence duplicates

        if (duplicates.length > 0) {
          console.log('⚠️ Institution duplicates found:', duplicates);
          
          return res.status(409).json({
            success: false,
            error: 'duplicate_detected',
            message: `S-au găsit ${duplicates.length} instituții similare în baza de date.`,
            duplicates,
            suggestion: duplicates.length === 1 
              ? 'Verificați dacă instituția nu există deja înainte de a continua.'
              : 'Verificați lista instituțiilor similare înainte de a continua.',
            canProceed: true
          });
        }
      }

      console.log('✅ No institution duplicates found, proceeding with creation');
    } else {
      console.log('🔄 Duplicate creation forced, skipping duplicate check');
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
        history, notable_productions, activities, achievements, is_public,
        last_edit_date
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 
        $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29,
        NOW()
      ) RETURNING *
    `;    const values = [
      newCode, name, name_en, type_id || '1', county, city, postal_code, address,
      telephone, fax, email, website, narrative, narrative_en,
      founded_year, description, director, capacity, wikipedia_url,
      image_url, facebook_url, instagram_url, youtube_url, awards,
      history, notable_productions, activities, achievements, is_public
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
    if (!req.body.name) {
      return res.status(400).json({
        success: false,
        error: 'Institution name is required'
      });
    }    const query = `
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
    `;    const values = [
      req.body.name, req.body.name_en, req.body.type_id, req.body.county, req.body.city, 
      req.body.postal_code, req.body.address, req.body.telephone, req.body.fax, req.body.email, 
      req.body.website, req.body.narrative, req.body.narrative_en, req.body.founded_year, 
      req.body.description, req.body.director, req.body.capacity, req.body.wikipedia_url, 
      req.body.image_url, req.body.facebook_url, req.body.instagram_url, req.body.youtube_url, 
      req.body.awards, req.body.history, req.body.notable_productions, req.body.activities, 
      req.body.achievements, id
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
      // Create AI settings table if it doesn't exist
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS ai_settings (
        id SERIAL PRIMARY KEY,
        enabled BOOLEAN DEFAULT true,
        max_tokens INTEGER DEFAULT 1500,
        temperature DECIMAL(3,2) DEFAULT 0.7,
        chat_enabled BOOLEAN DEFAULT true,
        page_enabled BOOLEAN DEFAULT true,
        search_enabled BOOLEAN DEFAULT true,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_by UUID REFERENCES __users(id)
      )
    `;
    
    await pool.query(createTableQuery);
    
    // Get current AI settings
    let settingsResult = await pool.query('SELECT * FROM ai_settings ORDER BY id DESC LIMIT 1');
    
    if (settingsResult.rows.length === 0) {      // Create default settings
      await pool.query(`
        INSERT INTO ai_settings (enabled, max_tokens, temperature, chat_enabled, page_enabled, search_enabled)
        VALUES (true, 1500, 0.7, true, true, true)
      `);
      settingsResult = await pool.query('SELECT * FROM ai_settings ORDER BY id DESC LIMIT 1');
    }
    
    const settings = settingsResult.rows[0];
      res.json({
      success: true,
      data: {
        enabled: settings.enabled,
        chatEnabled: settings.chat_enabled,
        pageEnabled: settings.page_enabled,
        searchEnabled: settings.search_enabled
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

// Associate image with production
router.post('/production/:productionId/images', async (req, res) => {
  try {
    const { productionId } = req.params;
    const { image_id, title = '', description = '' } = req.body;
    
    console.log('🔗 Associating image', image_id, 'with production', productionId);
    
    // Insert into __production_image table
    const insertQuery = `
      INSERT INTO __production_image (production_id, image_id, title, description, position, rank)
      VALUES ($1, $2, $3, $4, 0, 0)
      RETURNING id
    `;
    
    const result = await pool.query(insertQuery, [productionId, image_id, title, description]);
    
    res.json({
      success: true,
      association_id: result.rows[0].id,
      message: 'Image associated with production successfully'
    });
    
  } catch (error) {
    console.error('❌ Production image association error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to associate image with production',
      details: error.message
    });
  }
});

// Associate image with institution
router.post('/institution/:institutionId/images', async (req, res) => {
  try {
    const { institutionId } = req.params;
    const { image_id, title = '', description = '' } = req.body;
    
    console.log('🔗 Associating image', image_id, 'with institution', institutionId);
    
    // Insert into __institution_image table
    const insertQuery = `
      INSERT INTO __institution_image (institution_id, image_id, title, description, position, rank)
      VALUES ($1, $2, $3, $4, 0, 0)
      RETURNING id
    `;
    
    const result = await pool.query(insertQuery, [institutionId, image_id, title, description]);
    
    res.json({
      success: true,
      association_id: result.rows[0].id,
      message: 'Image associated with institution successfully'
    });
    
  } catch (error) {
    console.error('❌ Institution image association error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to associate image with institution',
      details: error.message
    });
  }
});

// Associate image with work
router.post('/work/:workId/images', async (req, res) => {
  try {
    const { workId } = req.params;
    const { image_id, title = '', description = '' } = req.body;
    
    console.log('🔗 Associating image', image_id, 'with work', workId);
    
    // Insert into __work_image table
    const insertQuery = `
      INSERT INTO __work_image (work_id, image_id, title, description)
      VALUES ($1, $2, $3, $4)
      RETURNING id
    `;
    
    const result = await pool.query(insertQuery, [workId, image_id, title, description]);
    
    res.json({
      success: true,
      association_id: result.rows[0].id,
      message: 'Image associated with work successfully'
    });
    
  } catch (error) {
    console.error('❌ Work image association error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to associate image with work',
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

// Gallery endpoint for productions (spectacole)
router.get('/images/gallery/production/:productionId', async (req, res) => {
  try {
    const { productionId } = req.params;
    const galleryQuery = `
      SELECT 
        pi.id as association_id,
        pi.image_id,
        pi.title,
        pi.description,
        pi.position,
        pi.rank
      FROM __production_image pi
      WHERE pi.production_id = $1::bigint
      ORDER BY pi.position ASC, pi.rank ASC, pi.id ASC
    `;
    
    const result = await pool.query(galleryQuery, [productionId]);    const images = result.rows.map(row => ({
      id: row.image_id,
      url: `/api/files/${row.image_id}`, // Use /api/files/ for both UUID and MD5 format - files endpoint handles both
      filename: row.title || `production_${productionId}_image_${row.position || row.association_id}`,
      title: row.title,
      description: row.description,
      position: row.position,
      rank: row.rank,
      association_id: row.association_id
    }));
    
    res.json({
      success: true,
      images: images,
      message: 'Production gallery loaded successfully'
    });
    
  } catch (error) {
    console.error('❌ Production gallery load error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load production gallery',
      details: error.message
    });
  }
});

// Gallery endpoint for institutions
router.get('/images/gallery/institution/:institutionId', async (req, res) => {
  try {
    const { institutionId } = req.params;
    console.log('📷 Getting gallery for institution:', institutionId);    // Get images associated with institution (without directus_files JOIN)
    const galleryQuery = `
      SELECT 
        ii.id as association_id,
        ii.image_id,
        ii.title,
        ii.description,
        ii.position,
        ii.rank
      FROM __institution_image ii
      WHERE ii.institution_id = $1::bigint
      ORDER BY ii.position ASC, ii.rank ASC, ii.id ASC
    `;
    
    const result = await pool.query(galleryQuery, [institutionId]);      const images = result.rows.map(row => ({
        id: row.image_id,
        url: `/api/files/${row.image_id}`, // Use /api/files/ for both UUID and MD5 format - files endpoint handles both
        filename: row.title || `institution_${institutionId}_image_${row.position || row.association_id}`,
        title: row.title,
        description: row.description,
        position: row.position,
        rank: row.rank,
        association_id: row.association_id
      }));
    
    res.json({
      success: true,
      images: images,
      message: 'Institution gallery loaded successfully'
    });
    
  } catch (error) {
    console.error('❌ Institution gallery load error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load institution gallery',
      details: error.message
    });
  }
});

// Gallery endpoint for works (lucrări)
router.get('/images/gallery/work/:workId', async (req, res) => {
  try {
    const { workId } = req.params;
    console.log('📷 Getting gallery for work:', workId);    // Get images associated with work (without directus_files JOIN)
    const galleryQuery = `
      SELECT 
        wi.id as association_id,
        wi.image_id,
        wi.title,
        wi.description
      FROM __work_image wi
      WHERE wi.work_id = $1::bigint
      ORDER BY wi.id ASC
    `;
    
    const result = await pool.query(galleryQuery, [workId]);    const images = result.rows.map(row => ({
        id: row.image_id,
        url: `/api/files/${row.image_id}`, // Use /api/files/ for both UUID and MD5 format - files endpoint handles both
        filename: row.title || `work_${workId}_image_${row.association_id}`,
        title: row.title,
        description: row.description,
        association_id: row.association_id
      }));
    
    res.json({
      success: true,
      images: images,
      message: 'Work gallery loaded successfully'
    });
    
  } catch (error) {
    console.error('❌ Work gallery load error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to load work gallery',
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
    
    // First try to get the image from directus_files table
    const fileQuery = `
      SELECT id, filename_download, title, type, filesize, data
      FROM directus_files
      WHERE id = $1
    `;
    
    const fileResult = await pool.query(fileQuery, [fileId]);
    
    if (fileResult.rows.length === 0) {
      console.log('❌ File not found in database:', fileId);
        // Check if fileId is MD5 hash format (32 hex chars) - redirect to images endpoint
      if (/^[a-f0-9]{32}$/.test(fileId)) {
        console.log('🔄 MD5 hash detected, redirecting to images endpoint:', fileId);
        return res.redirect(`/api/images/${fileId}`);
      }
      
      return res.status(404).json({ 
        success: false, 
        error: 'File not found' 
      });
    }
    
    const file = fileResult.rows[0];
    console.log('✅ Found file in database:', {
      id: file.id,
      filename: file.filename_download,
      type: file.type,
      size: file.filesize,
      hasData: !!file.data
    });
    
    // Check if file has binary data
    if (!file.data) {
      console.log('❌ File has no binary data:', fileId);
      return res.status(404).json({ 
        success: false, 
        error: 'File data not found' 
      });
    }
    
    // Set appropriate headers
    res.setHeader('Content-Type', file.type || 'image/jpeg');
    res.setHeader('Content-Length', file.filesize || file.data.length);
    res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
    res.setHeader('ETag', file.id);
    
    // Optional: Set content disposition for download
    if (file.filename_download) {
      res.setHeader('Content-Disposition', `inline; filename="${file.filename_download}"`);
    }
    
    console.log('✅ Serving file data:', {
      id: file.id,
      type: file.type,
      size: file.data.length
    });
    
    // Send the binary data
    res.send(file.data);
    
  } catch (error) {
    console.error('❌ File serving error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to serve file',
      details: error.message
    });
  }
});

// Debug endpoint to investigate image ID mismatch
router.get('/debug/images/:productionId', async (req, res) => {
  try {
    const { productionId } = req.params;
    console.log('🔍 DEBUG: Investigating image IDs for production:', productionId);

    // First check what database we're connected to
    const dbInfoQuery = 'SELECT current_database() as db_name';
    const dbInfo = await pool.query(dbInfoQuery);
    console.log('📊 Connected to database:', dbInfo.rows[0].db_name);

    // Get image IDs from __production_image
    const productionImages = await pool.query(`
      SELECT image_id, title, position, rank
      FROM __production_image 
      WHERE production_id = $1 
      ORDER BY position ASC 
      LIMIT 10
    `, [productionId]);

    console.log('📷 Production images found:', productionImages.rows.length);

    // Check which ones exist in directus_files
    const imageChecks = [];
    for (const img of productionImages.rows) {
      const fileCheck = await pool.query(`
        SELECT id, filename_download, title as file_title 
        FROM directus_files 
        WHERE id = $1
      `, [img.image_id]);
      
      imageChecks.push({
        image_id: img.image_id,
        title: img.title,
        position: img.position,
        rank: img.rank,
        exists_in_directus: fileCheck.rows.length > 0,
        filename: fileCheck.rows[0]?.filename_download || null,
        file_title: fileCheck.rows[0]?.file_title || null
      });
    }

    // Get sample actual files from directus_files
    const actualFiles = await pool.query(`
      SELECT id, filename_download, title 
      FROM directus_files 
      ORDER BY id 
      LIMIT 10
    `);

    // Get total counts
    const totalProductionImages = await pool.query(`
      SELECT COUNT(*) as count 
      FROM __production_image 
      WHERE production_id = $1
    `, [productionId]);

    const totalDirectusFiles = await pool.query(`
      SELECT COUNT(*) as count 
      FROM directus_files
    `);

    res.json({
      production_id: productionId,
      total_production_images: totalProductionImages.rows[0].count,
      total_directus_files: totalDirectusFiles.rows[0].count,
      production_images: imageChecks,
      sample_actual_files: actualFiles.rows,
      message: 'Debug data retrieved successfully'
    });

  } catch (error) {
    console.error('❌ DEBUG endpoint error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// PERSONS CRUD ENDPOINTS

// GET /persons - Lista persoane cu filtrare și paginare
router.get('/persons', optionalAuth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 1000, 
      search, 
      profession,
      nationality,
      sort = 'last_name',
      order = 'asc' 
    } = req.query;const offset = (page - 1) * limit;
    
    // Check if user is editor and needs institution filtering
    const isEditor = req.user && (req.user.role === 'editor' || req.user.role === 'Editor');
    const userInstitutionId = req.user?.institution_id;
    
    let query = `
      SELECT DISTINCT p.*, 
             c.name as country_name,
             p.qualifier as profession
      FROM __person p
      LEFT JOIN __country c ON p.country_id = c.id`;
    
    // For editors, add JOIN with productions and cast to filter by institution
    if (isEditor && userInstitutionId) {
      query += `
      INNER JOIN __cast cast ON p.id = cast.performer_id
      INNER JOIN __production prod ON cast.production_id = prod.id`;
    }
    
    query += `
      WHERE 1=1`;
    
    // Add institution filter for editors
    if (isEditor && userInstitutionId) {
      query += ` AND prod.institution_id = $1`;
    }    
    const params = [];
    let paramIndex = 1;
    
    // Add institution parameter for editors first
    if (isEditor && userInstitutionId) {
      params.push(userInstitutionId);
      paramIndex++;
    }

    // Add search filter with support for full names and normalized search (without diacritics)
    if (search || req.query.normalizedSearch) {
      const searchTerm = search || '';
      const normalizedSearchTerm = req.query.normalizedSearch || '';

      // First handle the regular search
      query += ` AND (
        p.first_name ILIKE $${paramIndex} 
        OR p.last_name ILIKE $${paramIndex}
        OR CONCAT(p.first_name, ' ', p.last_name) ILIKE $${paramIndex}
        OR CONCAT(p.last_name, ' ', p.first_name) ILIKE $${paramIndex}`;        params.push(`%${searchTerm}%`);
      paramIndex++;      // Add normalized search if provided (for matching without diacritics)
      // Using normalize_text function to handle diacritics properly
      if (normalizedSearchTerm) {
        query += ` OR 
          normalize_text(p.first_name) ILIKE $${paramIndex}
          OR normalize_text(p.last_name) ILIKE $${paramIndex}
          OR normalize_text(CONCAT(p.first_name, ' ', p.last_name)) ILIKE $${paramIndex}
          OR normalize_text(CONCAT(p.last_name, ' ', p.first_name)) ILIKE $${paramIndex}
        `;
        params.push(`%${normalizedSearchTerm.toLowerCase()}%`);
        paramIndex++;
      }
        query += `)`;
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

    const result = await pool.query(query, params);    // Get total count
    let countQuery = `
      SELECT COUNT(DISTINCT p.id) 
      FROM __person p
      LEFT JOIN __country c ON p.country_id = c.id`;
    
    // For editors, add same JOINs as in main query
    if (isEditor && userInstitutionId) {
      countQuery += `
      INNER JOIN __cast cast ON p.id = cast.performer_id
      INNER JOIN __production prod ON cast.production_id = prod.id`;
    }
    
    countQuery += `
      WHERE 1=1`;
    
    const countParams = [];
    let countParamIndex = 1;
    
    // Add institution filter for editors
    if (isEditor && userInstitutionId) {
      countQuery += ` AND prod.institution_id = $${countParamIndex}`;
      countParams.push(userInstitutionId);
      countParamIndex++;
    }if (search) {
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
      } else {        try {
          // Only log if we actually find an image to reduce noise
          const imageQuery = `
            SELECT f.id, f.filename_disk, f.filename_download, f.type
            FROM __person_image pi
            JOIN directus_files f ON pi.image_id::text = f.id::text
            WHERE pi.person_id = $1::bigint
            ORDER BY pi.position ASC, pi.id ASC
            LIMIT 1
          `;
          const imageResult = await pool.query(imageQuery, [person.id]);
          
          if (imageResult.rows.length > 0) {
            const imageFile = imageResult.rows[0];
            profileImage = `/api/files/${imageFile.id}`;
          }
          // Removed the noise log for "no image found"
          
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
router.post('/persons', authenticateToken, requireeditor, async (req, res) => {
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
          suggestion: 'Verificați dacă această persoană există deja în sistem sau modificați datele pentru a le diferenția.'
        });
      } else {
        // Same name but different context - log warning but allow creation
        console.log('⚠️ Creating person with same name but different context:', {
          new: `${finalFirstName} ${finalLastName}`,
          existing: duplicateResult.rows.map(p => `${p.first_name} ${p.last_name} (${p.dates})`).join(', ')        });      }    } else {
      console.log('🔄 Forcing duplicate creation as requested by user');
    }    } // End of !forceDuplicateCreation check
    // End of duplicate check

    // Build dates string from available data
    let datesString = '';
    if (birth_date && death_date) {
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
        wikipedia_url, imdb_url, cinemagia_url, 
        other_names, sex, nationality, image_url, bibliography, created_by, last_edit_date
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 
        $15, $16, $17, $18, $19, $20, $21, $22, NOW()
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
      req.body.career_highlights,      req.body.birth_place,
      req.body.death_place,
      req.body.wikipedia_url,
      req.body.imdb_url,
      req.body.cinemagia_url,
      req.body.other_names,
      req.body.sex,
      req.body.nationality,
      finalImageUrl,
      req.body.bibliography,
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
router.put('/persons/:id', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;
    console.log('📝 Updating person:', id, 'with data:', req.body);
    console.log('👤 User updating person:', {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      institution_id: req.user.institution_id    });const {
      first_name,
      last_name,
      qualification,
      profession,
      birth_date,
      death_date,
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
        if (birth_date && death_date) {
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
        }      }
    }    // Build dates string from available data
    let datesString = '';
    if (birth_date && death_date) {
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
      };      countryIdValue = countryMapping[nationality] || null;
    }    // Set actor flag based on profession
    const actorFlag = Boolean(profession && profession.toLowerCase().includes('actor'));
    console.log('🎭 Actor flag calculation:', {
      profession: profession,
      professionType: typeof profession,
      professionLength: profession ? profession.length : 'null/undefined',
      actorFlag: actorFlag,
      actorFlagType: typeof actorFlag
    });

    // Update work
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
        other_names = $17,
        sex = $18,
        nationality = $19,
        image_url = $20,
        bibliography = $21,
        last_edit_date = NOW()
      WHERE id = $22
      RETURNING *
    `;    const values = [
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
      other_names,
      sex,
      nationality,
      image_url,
      req.body.bibliography,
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
router.get('/works', optionalAuth, async (req, res) => {  try {    const {
      page = 1,
      limit = 10000,  // Increased to show all 6,762 works without limits
      search = '',
      category = '',
      genre = '',
      language = '',
      year = '',
      publicationPlace = '',
      authorId = '',
      sort = 'name_ro',
      order = 'asc'
    } = req.query;

    const offset = (page - 1) * limit;
    
    // Check if user is editor and needs institution filtering
    const isEditor = req.user && (req.user.role === 'editor' || req.user.role === 'Editor');
    const userInstitutionId = req.user?.institution_id;    // Build dynamic query with filters - simplified to avoid GROUP BY issues
    let query = `
      SELECT w.*,
             wc.name as category_name
      FROM __work w
      LEFT JOIN __work_category wc ON w.category_id = wc.id`;
    
    // For editors, add JOIN with productions to filter by institution
    if (isEditor && userInstitutionId) {
      query += `
      INNER JOIN __production prod ON w.id = prod.work_id`;
    }
    
    query += `
      WHERE 1=1
    `;

    const params = [];
    let paramIndex = 1;
    
    // Add institution filter for editors
    if (isEditor && userInstitutionId) {
      query += ` AND prod.institution_id = $${paramIndex}`;
      params.push(userInstitutionId);
      paramIndex++;
    }// Add search filter with diacritics normalization
    if (search || req.query.normalizedSearch) {
      const searchTerm = search || '';
      const normalizedSearchTerm = req.query.normalizedSearch || '';

      // First handle the regular search
      query += ` AND (
        w.name_ro ILIKE $${paramIndex} 
        OR w.name_original ILIKE $${paramIndex}
        OR w.description ILIKE $${paramIndex}`;
      
      params.push(`%${searchTerm}%`);
      paramIndex++;

      // Add normalized search if provided (for matching without diacritics)
      if (normalizedSearchTerm) {
        query += ` OR 
          normalize_text(w.name_ro) ILIKE $${paramIndex}
          OR normalize_text(w.name_original) ILIKE $${paramIndex}
          OR normalize_text(w.description) ILIKE $${paramIndex}
        `;
        params.push(`%${normalizedSearchTerm.toLowerCase()}%`);
        paramIndex++;
      }
      
      query += `)`;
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
    }    // Add year filter
    if (year) {
      query += ` AND (w.year_written = $${paramIndex} OR w.publication_year = $${paramIndex})`;
      params.push(year);
      paramIndex++;
    }    // Add publication place filter
    if (publicationPlace) {
      query += ` AND w.publication_place ILIKE $${paramIndex}`;
      params.push(`%${publicationPlace}%`);
      paramIndex++;
    }    // Add author filter
    if (authorId) {
      query += ` AND EXISTS (SELECT 1 FROM __work_author wa WHERE wa.work_id = w.id AND wa.author_id = $${paramIndex})`;
      params.push(authorId);
      paramIndex++;
    }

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
    let countParamIndex = 1;    // Add search filter with diacritics normalization for count query
    if (search || req.query.normalizedSearch) {
      const searchTerm = search || '';
      const normalizedSearchTerm = req.query.normalizedSearch || '';

      countQuery += ` AND (
        w.name_ro ILIKE $${countParamIndex} 
        OR w.name_original ILIKE $${countParamIndex}
        OR w.description ILIKE $${countParamIndex}`;
      
      countParams.push(`%${searchTerm}%`);
      countParamIndex++;

      // Add normalized search if provided (for matching without diacritics)
      if (normalizedSearchTerm) {
        countQuery += ` OR 
          normalize_text(w.name_ro) ILIKE $${countParamIndex}
          OR normalize_text(w.name_original) ILIKE $${countParamIndex}
          OR normalize_text(w.description) ILIKE $${countParamIndex}
        `;
        countParams.push(`%${normalizedSearchTerm.toLowerCase()}%`);
        countParamIndex++;
      }
      
      countQuery += `)`;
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
    }    if (year) {
      countQuery += ` AND (w.year_written = $${countParamIndex} OR w.publication_year = $${countParamIndex})`;
      countParams.push(year);
      countParamIndex++;
    }    // Add publication place filter to count query
    if (publicationPlace) {
      countQuery += ` AND w.publication_place ILIKE $${countParamIndex}`;
      countParams.push(`%${publicationPlace}%`);
      countParamIndex++;
    }

    // Add author filter to count query
    if (authorId) {
      countQuery += ` AND wa.author_id = $${countParamIndex}`;
      countParams.push(authorId);
      countParamIndex++;
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);    // Transform data to match frontend expectations and get authors for each work
    const transformedData = await Promise.all(result.rows.map(async (work) => {
      // Get authors for this work
      let authors_names = '';
      try {
        const authorsQuery = `
          SELECT CONCAT(p.first_name, ' ', p.last_name) as author_name
          FROM __work_author wa
          LEFT JOIN __person p ON wa.author_id = p.id
          WHERE wa.work_id = $1
          ORDER BY wa.id ASC
        `;
        const authorsResult = await pool.query(authorsQuery, [work.id]);
        authors_names = authorsResult.rows.map(row => row.author_name).join(', ');
      } catch (err) {
        console.warn('Could not load authors for work', work.id, ':', err.message);
      }

      return {
        ...work,
        title: work.name_ro,
        originalTitle: work.name_original,
        category: work.category_name,
        authors_names,
        authors: authors_names ? authors_names.split(', ') : [],
        yearWritten: work.year_written,
        publicationYear: work.publication_year,
        publicationPlace: work.publication_place,
        imageUrl: work.image_url,
        wikipediaUrl: work.wikipedia_url,
        websiteUrl: work.website_url
      };
    }));console.log(`✅ Found ${result.rows.length} works (total: ${total})`);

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
    console.error('❌ Error fetching works:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// GET /works/search-by-title - Căutare lucrări după titlu pentru maparea din spectacole
router.get('/works/search-by-title', async (req, res) => {

  try {
    const { title } = req.query;
    
    if (!title || !title.trim()) {
      return res.status(400).json({ 
        success: false, 
        error: 'Title parameter is required' 
      });
    }

    const searchTerm = title.trim();
    // Use fuzzy matching with ILIKE and remove diacritics for better matching
    const query = `
      SELECT DISTINCT 
        w.id,
        w.name_ro,
        w.name_original,
        w.title,
        w.original_title,
        w.description,
        w.description_en,
        w.short_desc,
        w.short_desc_en,
        w.genre,
        w.language,
        w.year_written,
        w.publication_year,
        wc.name as category_name,
        -- Calculate relevance score
        CASE 
          WHEN LOWER(w.name_ro) = LOWER($1) THEN 100
          WHEN LOWER(w.name_original) = LOWER($1) THEN 95
          WHEN LOWER(w.title) = LOWER($1) THEN 90
          WHEN LOWER(w.original_title) = LOWER($1) THEN 85
          WHEN w.name_ro ILIKE $2 THEN 75
          WHEN w.name_original ILIKE $2 THEN 70
          WHEN w.title ILIKE $2 THEN 65
          WHEN w.original_title ILIKE $2 THEN 60
          WHEN w.description ILIKE $2 THEN 50
          WHEN w.short_desc ILIKE $2 THEN 45
          ELSE 0
        END as relevance_score,
        -- Also get author information
        string_agg(
          CONCAT(p.first_name, ' ', p.last_name), 
          ', ' ORDER BY wa.id
        ) as authors_names
      FROM __work w
      LEFT JOIN __work_category wc ON w.category_id = wc.id
      LEFT JOIN __work_author wa ON w.id = wa.work_id
      LEFT JOIN __person p ON wa.author_id = p.id
      WHERE (
        w.name_ro ILIKE $2
        OR w.name_original ILIKE $2
        OR w.title ILIKE $2
        OR w.original_title ILIKE $2
        -- Also search in description for broader matches
        OR w.description ILIKE $2
        OR w.short_desc ILIKE $2
        OR w.description_en ILIKE $2
        OR w.short_desc_en ILIKE $2
      )
      GROUP BY w.id, wc.name
      ORDER BY relevance_score DESC, w.name_ro ASC
      LIMIT 20
    `;

    const result = await pool.query(query, [searchTerm, `%${searchTerm}%`]);
    
      // Transform results to include best title match
    const works = result.rows.map(work => ({
      ...work,
      best_matching_title: 
        work.name_ro?.toLowerCase() === searchTerm.toLowerCase() ? work.name_ro :
        work.name_original?.toLowerCase() === searchTerm.toLowerCase() ? work.name_original :
        work.title?.toLowerCase() === searchTerm.toLowerCase() ? work.title :
        work.original_title?.toLowerCase() === searchTerm.toLowerCase() ? work.original_title :
        work.name_ro || work.name_original || work.title
    }));

    res.json({
      success: true,
      data: works,
      query: searchTerm,
      found: result.rows.length
    });

  } catch (error) {
    console.error('❌ Error searching works by title:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to search works by title' 
    });
  }
});

// GET /works/:id - Obținere lucrare specifică
router.get('/works/:id', async (req, res) => {
  try {
    const { id } = req.params;const query = `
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
router.post('/works', authenticateToken, requireeditor, async (req, res) => {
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
      historical_context,      literary_analysis,
      reception_impact,
      notable_quotes,
      authors = [],
      forceDuplicateCreation // Flag to force creation despite duplicates
    } = req.body;

    // Validate required fields
    if (!name_ro) {
      return res.status(400).json({ 
        success: false,
        error: 'Name in Romanian is required' 
      });
    }

    // Check for duplicates unless forceDuplicateCreation is true
    if (!forceDuplicateCreation) {
      console.log('🔍 Checking for work duplicates...');
      
      // Build duplicate detection query
      let duplicateQuery = `
        SELECT w.id, w.name_ro, w.name_original, w.genre, w.language, 
               w.year_written, w.publication_year, w.publication_place,
               wc.name as category_name
        FROM __work w
        LEFT JOIN __work_category wc ON w.category_id = wc.id
        WHERE 1=1
      `;
      const queryParams = [];
      let paramIndex = 1;

      // Check for exact title match (Romanian name)
      if (name_ro) {
        duplicateQuery += ` AND LOWER(w.name_ro) = LOWER($${paramIndex})`;
        queryParams.push(name_ro.trim());
        paramIndex++;
      }
      
      // Check for exact original title match
      if (name_original) {
        duplicateQuery += ` AND LOWER(w.name_original) = LOWER($${paramIndex})`;
        queryParams.push(name_original.trim());
        paramIndex++;
      }

      // Check for same premiere date if provided
      if (year_written) {
        duplicateQuery += ` AND w.year_written = $${paramIndex}`;
        queryParams.push(year_written);
        paramIndex++;
      }
      
      // Check for same publication year if provided
      if (publication_year) {
        duplicateQuery += ` AND w.publication_year = $${paramIndex}`;
        queryParams.push(publication_year);
        paramIndex++;
      }
      
      // Check for same publication place if provided
      if (publication_place) {
        duplicateQuery += ` AND LOWER(w.publication_place) = LOWER($${paramIndex})`;
        queryParams.push(publication_place.trim());
        paramIndex++;
      }
      
      // Check for same genre if provided
      if (genre) {
        duplicateQuery += ` AND LOWER(w.genre) = LOWER($${paramIndex})`;
        queryParams.push(genre.trim());
        paramIndex++;
      }
      
      // Check for same language if provided
      if (language) {
        duplicateQuery += ` AND LOWER(w.language) = LOWER($${paramIndex})`;
        queryParams.push(language.trim());
        paramIndex++;
      }
      
      duplicateQuery += ` LIMIT 5`; // Limit potential duplicates
      
      const duplicateResult = await pool.query(duplicateQuery, queryParams);
      
      if (duplicateResult.rows.length > 0) {
        console.log('⚠️ Potential duplicates found:', duplicateResult.rows.length);
        
        // Calculate similarity scores and prepare response
        const duplicates = duplicateResult.rows.map(duplicate => {
          let score = 0;
          let reasons = [];
          
          // Title match (already filtered by exact match)
          score += 40;
          reasons.push('Titlu identic');
          
          // Original title match
          if (duplicate.name_original && name_original && 
              duplicate.name_original.toLowerCase() === name_original.toLowerCase()) {
            score += 35;
            reasons.push('Titlu original identic');
          }

          // Year match (written or publication)
          const duplicateYear = duplicate.year_written || duplicate.publication_year;
          const newYear = year_written || publication_year;
          if (duplicateYear && newYear && duplicateYear === newYear) {
            score += 15;
            reasons.push(`An identic (${duplicateYear})`);
          }

          // Genre match
          if (duplicate.genre && genre && 
              duplicate.genre.toLowerCase() === genre.toLowerCase()) {
            score += 10;
            reasons.push(`Gen identic (${duplicate.genre})`);
          }
          
          return {
            id: duplicate.id,
            title: duplicate.name_ro,
            originalTitle: duplicate.name_original,
            genre: duplicate.genre,
            year: duplicateYear,
            category: duplicate.category_name,
            score,
            reasons
          };
        });
        
        // Filter out low-score matches (below 50% similarity)
        const significantDuplicates = duplicates.filter(d => d.similarity_score >= 50);
        
        if (significantDuplicates.length > 0) {
          console.log('🚫 Significant duplicates detected, returning 409');
          
          // Prepare duplicate warning response
          const duplicateResponse = {
            message: `S-au găsit ${significantDuplicates.length} lucrări similare în baza de date. Verifică dacă nu cumva acestea există deja.`,
            duplicates: significantDuplicates,
            suggestion: significantDuplicates.length === 1 
              ? 'Recomandăm să verifici lucrarea existentă înainte de a adăuga una nouă.'
              : 'Recomandăm să verifici lucrările existente înainte de a adăuga una nouă.',
            similarity_threshold: 50,
            detected_matches: significantDuplicates.length
          };
          
          return res.status(409).json({
            success: false,
            error: 'Duplicate work detected',
            duplicate_warning: duplicateResponse,
            ...duplicateResponse
          });
        }
      }
      
      console.log('✅ No significant duplicates found, proceeding with creation');
    } else {
      console.log('⚠️ Duplicate creation forced by user, skipping duplicate check');
    }

    // Generate a unique reference for the work
    const refQuery = 'SELECT MAX(CAST(SUBSTRING(reference FROM 2) AS BIGINT)) as max_ref FROM __work WHERE reference ~ \'^T[0-9]+$\'';
    const refResult = await pool.query(refQuery);
    const maxRef = refResult.rows[0].max_ref || 0;
    const newReference = `T${String(maxRef + 1).padStart(12, '0')}`;    const query = `
      INSERT INTO __work (
        reference, name_ro, name_original, category_id, description, 
        description_en, short_desc, short_desc_en, genre, language,
        year_written, publication_year, publication_place, publisher, 
        isbn, pages, image_url, wikipedia_url, website_url, 
        goodreads_url, historical_context, literary_analysis, reception_impact, 
        notable_quotes, bibliography
      ) VALUES (
        $1, $2, $3, $4, $5, 
        $6, $7, $8, $9, $10,
        $11, $12, $13, $14, $15, 
        $16, $17, $18, $19, $20, 
        $21, $22, $23, $24, $25
      ) RETURNING *
    `;

    const values = [
      newReference, 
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
      req.body.bibliography
    ];console.log('🎭 Executing work insert with', values.length, 'parameters for', 25, 'columns');
    console.log('📝 Work data being inserted:', {
      reference: newReference,
      title_ro: name_ro,
      title_original: name_original,
      category_id: category_id
    });

    const result = await pool.query(query, values);
    const newWork = result.rows[0];

    console.log('✅ Work created successfully:', newWork.name_ro);

    // Insert authors if provided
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
    } = req.body;    // Update work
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
        bibliography = $24,
        updated_at = NOW()
      WHERE id = $25
      RETURNING *
    `;

    const values = [
      name_ro, name_original, category_id, description, description_en,
      short_desc, short_desc_en, genre, language, year_written,
      publication_year, publication_place, publisher, isbn, pages,
      image_url, wikipedia_url, website_url, goodreads_url,
      historical_context, literary_analysis, reception_impact, notable_quotes,
      req.body.bibliography,
      id
    ];

    const result = await pool.query(updateQuery, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'Work not found' 
      });
    }

    // Update authors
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

// ============= FILTER OPTIONS ENDPOINTS =============

// TEMPORARY DEBUG ENDPOINT - REMOVE AFTER DEBUGGING
router.get('/debug/vocabulary-requests', async (req, res) => {
  try {
    console.log('🐛 DEBUG: Checking vocabulary requests...');
    
    // Check total vocabulary requests
    const totalQuery = 'SELECT COUNT(*) as total FROM vocabulary_requests';
    const totalResult = await pool.query(totalQuery);
    
    // Check all vocabulary requests
    const allQuery = 'SELECT * FROM vocabulary_requests ORDER BY created_at DESC LIMIT 20';
    const allResult = await pool.query(allQuery);
    
    // Check production genre requests specifically
    const genreQuery = `SELECT * FROM vocabulary_requests WHERE entity_type = 'production' AND request_type = 'genre' ORDER BY created_at DESC`;
    const genreResult = await pool.query(genreQuery);
    
    // Check approved production genre requests
    const approvedQuery = `SELECT * FROM vocabulary_requests WHERE entity_type = 'production' AND request_type = 'genre' AND status = 'approved' ORDER BY created_at DESC`;
    const approvedResult = await pool.query(approvedQuery);
      // Check for 'Comedie neagra' specifically
    const comedieQuery = `SELECT * FROM vocabulary_requests WHERE requested_value ILIKE '%comedie%neagra%' OR requested_value ILIKE '%comedie%neagră%'`;
    const comedieResult = await pool.query(comedieQuery);
    
    res.json({
      success: true,
      debug: {
        total_vocabulary_requests: totalResult.rows[0].total,
        all_requests_sample: allResult.rows,
        production_genre_requests: genreResult.rows,
        approved_production_genre_requests: approvedResult.rows,
        comedie_neagra_requests: comedieResult.rows
      }
    });
  } catch (error) {
    console.error('❌ Debug vocabulary requests error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Get filter options for productions
router.get('/filter-options/productions', async (req, res) => {
  try {
    console.log('🔍 Getting production filter options...');
    
    // EMERGENCY FIX: Add missing entity_type column to vocabulary_requests table
    try {
      await pool.query(`
        ALTER TABLE vocabulary_requests 
        ADD COLUMN IF NOT EXISTS entity_type VARCHAR(50);
      `);
      console.log('✅ Added entity_type column to vocabulary_requests table');
      
      await pool.query(`
        ALTER TABLE vocabulary_requests 
        ADD COLUMN IF NOT EXISTS request_type VARCHAR(50);
      `);
      console.log('✅ Added request_type column to vocabulary_requests table');
        await pool.query(`
        ALTER TABLE vocabulary_requests 
        ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'pending';
      `);
      console.log('✅ Added status column to vocabulary_requests table');
      
      // Add requested_value column
      await pool.query(`
        ALTER TABLE vocabulary_requests 
        ADD COLUMN IF NOT EXISTS requested_value TEXT;
      `);
      console.log('✅ Added requested_value column to vocabulary_requests table');
    } catch (alterError) {
      console.log('⚠️ Columns may already exist:', alterError.message);
    }
    
    // DEBUG: Check if vocabulary_requests table exists and has data
    const tableCheckQuery = `SELECT COUNT(*) as total FROM vocabulary_requests`;
    const tableCheckResult = await pool.query(tableCheckQuery);
    console.log('🎭 DEBUG - Total vocabulary_requests records:', tableCheckResult.rows[0].total);
    
    // Skip vocabulary_requests queries if they cause errors and use fallback data
    let genres = ['Dramă', 'Comedie', 'Tragedie', 'Musical', 'Operă', 'Balet'];
    let types = ['Teatru', 'Operă', 'Balet', 'Concert', 'Recital'];
    let languages = ['Română', 'Engleză', 'Franceză', 'Germană'];
    
    // Get genres - from genre field in __production table (but many are null)
    const genresQuery = `
      SELECT DISTINCT genre 
      FROM __production 
      WHERE genre IS NOT NULL AND genre != '' 
      ORDER BY genre
    `;
    const genresResult = await pool.query(genresQuery);
    const existingGenres = genresResult.rows.map(row => row.genre);    // Get approved genre vocabulary items
    const approvedGenresQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'production' 
        AND request_type = 'genre' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedGenresResult = await pool.query(approvedGenresQuery);
    const approvedGenres = approvedGenresResult.rows.map(row => row.requested_value);
    
    // DEBUG: Log approved genres
    console.log('🎭 DEBUG - Approved genres from vocabulary_requests:', approvedGenres);
    console.log('🎭 DEBUG - Approved genres query result rows:', approvedGenresResult.rows.length);    // Add hardcoded genres from production forms (using values, not labels)
    const hardcodedGenres = [
      'drama', 'comedie', 'tragedie', 'musical', 'opera', 'balet', 'opereta', 
      'dans', 'concert', 'recital', 'spectacol_coregrafic', 'teatru_pentru_copii', 'altele'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options
    let allGenres = [...new Set([...existingGenres, ...approvedGenres, ...hardcodedGenres])];
    genres = allGenres.sort();
    
    // Get production types - from production_type field (but many are null)
    const typesQuery = `
      SELECT DISTINCT production_type 
      FROM __production 
      WHERE production_type IS NOT NULL AND production_type != '' 
      ORDER BY production_type
    `;
    const typesResult = await pool.query(typesQuery);
    const existingTypes = typesResult.rows.map(row => row.production_type);
      // Get approved production type vocabulary items
    const approvedTypesQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'production' 
        AND request_type = 'type' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedTypesResult = await pool.query(approvedTypesQuery);
    const approvedTypes = approvedTypesResult.rows.map(row => row.requested_value);    // Add hardcoded production types from production forms
    const hardcodedTypes = [
      'teatru', 'opera', 'balet', 'opereta', 'musical', 'dans', 'concert', 'spectacol_coupe', 'film', 'altele'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options
    let allTypes = [...new Set([...existingTypes, ...approvedTypes, ...hardcodedTypes])];
    types = allTypes.sort();
    
    // Get languages - from language field 
    const languagesQuery = `
      SELECT DISTINCT language 
      FROM __production 
      WHERE language IS NOT NULL AND language != '' 
      ORDER BY language
    `;
    const languagesResult = await pool.query(languagesQuery);
    const existingLanguages = languagesResult.rows.map(row => row.language);
      // Get approved language vocabulary items
    const approvedLanguagesQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'production' 
        AND request_type = 'language' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedLanguagesResult = await pool.query(approvedLanguagesQuery);
    const approvedLanguages = approvedLanguagesResult.rows.map(row => row.requested_value);
      // Add hardcoded languages from production forms  
    const hardcodedLanguages = [
      'romana', 'engleza', 'franceza', 'germana', 'italiana', 'spaniola', 'rusa', 
      'maghiara', 'bulgara', 'sarba', 'ucraineana', 'altele'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options
    const allLanguages = [...new Set([...existingLanguages, ...approvedLanguages, ...hardcodedLanguages])];
    languages = allLanguages.sort();// Get cities - primarily from institution cities, with fallback to venue parsing
    const citiesQuery = `
      SELECT DISTINCT city FROM (
        -- Get cities from institutions
        SELECT i.city 
        FROM __institution i
        INNER JOIN __production p ON p.institution_id = i.id
        WHERE i.city IS NOT NULL AND i.city != '' 
        
        UNION
        
        -- Add some common Romanian cities if venues contain them
        SELECT 'București' as city WHERE EXISTS (
          SELECT 1 FROM __production WHERE venue LIKE '%București%'
        )
        UNION
        SELECT 'Cluj-Napoca' as city WHERE EXISTS (
          SELECT 1 FROM __production WHERE venue LIKE '%Cluj%'
        )
        UNION  
        SELECT 'Iași' as city WHERE EXISTS (
          SELECT 1 FROM __production WHERE venue LIKE '%Iași%'
        )
        UNION
        SELECT 'Timișoara' as city WHERE EXISTS (
          SELECT 1 FROM __production WHERE venue LIKE '%Timișoara%'
        )
        UNION
        SELECT 'Constanța' as city WHERE EXISTS (
          SELECT 1 FROM __production WHERE venue LIKE '%Constanța%'
        )
      ) cities_union
      ORDER BY city
    `;
    const citiesResult = await pool.query(citiesQuery);
    const cities = citiesResult.rows.map(row => row.city);
    
    // Get institutions - from __institution table joined with productions
    const institutionsQuery = `
      SELECT DISTINCT i.name 
      FROM __institution i
      INNER JOIN __production p ON p.institution_id = i.id
      WHERE i.name IS NOT NULL AND i.name != ''
      ORDER BY i.name
    `;
    const institutionsResult = await pool.query(institutionsQuery);
    const institutions = institutionsResult.rows.map(row => row.name);
    
    // Get years from premiere_date
    const yearsQuery = `
      SELECT DISTINCT EXTRACT(YEAR FROM TO_DATE(premiere_date, 'YYYY-MM-DD')) as year
      FROM __production 
      WHERE premiere_date IS NOT NULL AND premiere_date != ''
      AND premiere_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      ORDER BY year DESC
    `;
    const yearsResult = await pool.query(yearsQuery);
    const years = yearsResult.rows.map(row => row.year ? row.year.toString() : null).filter(Boolean);
    
    console.log('✅ Production filter options:', {
      genres: genres.length,
      types: types.length,
      languages: languages.length,
      cities: cities.length,
      institutions: institutions.length,
      years: years.length
    });
    
    res.json({
      success: true,
      data: {
        genres,
        types,
        languages,
        cities,
        institutions,
        years
      }
    });
  } catch (error) {
    console.error('❌ Error getting production filter options:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get production filter options' 
    });  }
});

// Get filter options for works
router.get('/filter-options/works', async (req, res) => {
  try {
    console.log('🔍 Getting works filter options...');
      // Get ALL categories from __work_category table - no limits
    const categoriesQuery = `
      SELECT DISTINCT wc.name 
      FROM __work_category wc
      LEFT JOIN __work w ON w.category_id = wc.id
      WHERE wc.name IS NOT NULL AND wc.name != ''
      ORDER BY wc.name
    `;
    const categoriesResult = await pool.query(categoriesQuery);
    const existingCategories = categoriesResult.rows.map(row => row.name);
    
    // Get approved work category vocabulary items
    const approvedCategoriesQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'work' 
        AND request_type = 'category' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedCategoriesResult = await pool.query(approvedCategoriesQuery);
    const approvedCategories = approvedCategoriesResult.rows.map(row => row.requested_value);
      // Add hardcoded categories from work forms
    const hardcodedCategories = [
      'Teatru', 'Roman', 'Poezie', 'Dramă', 'Nuvelă', 'Eseu', 'Proză', 'Operă', 'Operetă', 'Musical', 'Balet'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options
    let allCategories = [...new Set([...existingCategories, ...approvedCategories, ...hardcodedCategories])];
    const categories = allCategories.sort();    // Get ALL genres from works table - no limits
    const genresQuery = `
      SELECT DISTINCT genre 
      FROM __work 
      WHERE genre IS NOT NULL 
        AND genre != '' 
        AND LENGTH(TRIM(genre)) > 1
      ORDER BY genre
    `;
    const genresResult = await pool.query(genresQuery);
    const existingGenres = genresResult.rows.map(row => row.genre);
    
    // Get approved work genre vocabulary items
    const approvedGenresQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'work' 
        AND request_type = 'genre' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedGenresResult = await pool.query(approvedGenresQuery);
    const approvedGenres = approvedGenresResult.rows.map(row => row.requested_value);      // Add hardcoded genres from work forms
    const hardcodedGenres = [
      'Dramă', 'Comedie', 'Tragedie', 'Roman', 'Nuvelă', 'Poezie', 'Eseu', 'Proză scurtă', 'Epic', 'Liric'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options
    let allGenres = [...new Set([...existingGenres, ...approvedGenres, ...hardcodedGenres])];
    const genres = allGenres.sort();    // Get ALL languages from works table - no limits
    const languagesQuery = `
      SELECT DISTINCT language 
      FROM __work 
      WHERE language IS NOT NULL 
        AND language != '' 
        AND LENGTH(TRIM(language)) > 1
      UNION
      SELECT DISTINCT original_language as language
      FROM __work 
      WHERE original_language IS NOT NULL 
        AND original_language != ''
        AND LENGTH(TRIM(original_language)) > 1
      ORDER BY language
    `;
    const languagesResult = await pool.query(languagesQuery);
    const existingLanguages = languagesResult.rows.map(row => row.language);
    
    // Get approved work language vocabulary items
    const approvedLanguagesQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'work' 
        AND request_type = 'language' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedLanguagesResult = await pool.query(approvedLanguagesQuery);
    const approvedLanguages = approvedLanguagesResult.rows.map(row => row.requested_value);      // Add hardcoded languages from work forms
    const hardcodedLanguages = [
      'Română', 'Engleză', 'Franceză', 'Germană', 'Italiană', 'Spaniolă', 'Rusă', 'Maghiară'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options
    let allLanguages = [...new Set([...existingLanguages, ...approvedLanguages, ...hardcodedLanguages])];
    const languages = allLanguages.sort();
      // Get publication places from works table - enhance with more data
    const publicationPlacesQuery = `
      SELECT DISTINCT publication_place 
      FROM __work 
      WHERE publication_place IS NOT NULL AND publication_place != '' 
      UNION
      SELECT DISTINCT c.name as publication_place
      FROM __work w
      INNER JOIN __country c ON w.country_id = c.id
      WHERE c.name IS NOT NULL AND c.name != ''
      ORDER BY publication_place
    `;
    const publicationPlacesResult = await pool.query(publicationPlacesQuery);
    const existingPublicationPlaces = publicationPlacesResult.rows.map(row => row.publication_place);
    
    // Get approved work publication place vocabulary items
    const approvedPublicationPlacesQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'work' 
        AND request_type = 'publication_place' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedPublicationPlacesResult = await pool.query(approvedPublicationPlacesQuery);
    const approvedPublicationPlaces = approvedPublicationPlacesResult.rows.map(row => row.requested_value);
    
    // Combine existing and approved publication places, removing duplicates
    let allPublicationPlaces = [...new Set([...existingPublicationPlaces, ...approvedPublicationPlaces])];
    
    // Add fallback publication places if empty
    if (allPublicationPlaces.length === 0) {
      allPublicationPlaces = ['București', 'Cluj-Napoca', 'Iași', 'Paris', 'London', 'New York'];
    }
    const publicationPlaces = allPublicationPlaces.sort();
    
    // Get years from works table
    const yearsQuery = `
      SELECT DISTINCT year_written 
      FROM __work 
      WHERE year_written IS NOT NULL 
      ORDER BY year_written DESC
    `;
    const yearsResult = await pool.query(yearsQuery);
    const years = yearsResult.rows.map(row => row.year_written);
    
    // Get authors from work_author relationship
    const authorsQuery = `
      SELECT DISTINCT p.id, CONCAT(p.first_name, ' ', p.last_name) as name
      FROM __person p
      INNER JOIN __work_author wa ON p.id = wa.author_id
      INNER JOIN __work w ON wa.work_id = w.id
      WHERE p.first_name IS NOT NULL AND p.last_name IS NOT NULL
      ORDER BY name
    `;
    const authorsResult = await pool.query(authorsQuery);
    const authors = authorsResult.rows.map(row => ({
      id: row.id,
      name: row.name
    }));
    
    console.log('✅ Works filter options loaded:', {
      categories: categories.length,
      genres: genres.length,
      languages: languages.length,
      publicationPlaces: publicationPlaces.length,
      years: years.length,
      authors: authors.length
    });
    
    res.json({
      success: true,
      data: {
        categories,
        genres,
        languages,
        publicationPlaces,
        years,
        authors
      }
    });
  } catch (error) {
    console.error('❌ Error getting works filter options:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get works filter options' 
    });
  }
});

// Get filter options for persons
router.get('/filter-options/persons', async (req, res) => {
  try {
    console.log('🔍 Getting person filter options...');
      // Get professions from qualifier field with better filtering
    const professionsQuery = `
      SELECT DISTINCT qualifier 
      FROM __person 
      WHERE qualifier IS NOT NULL 
        AND qualifier != '' 
        AND qualifier != 'Unknown'
        AND LENGTH(TRIM(qualifier)) > 2
      ORDER BY qualifier
    `;
    const professionsResult = await pool.query(professionsQuery);
    const existingProfessions = professionsResult.rows.map(row => row.qualifier);
      // Get approved profession vocabulary items
    const approvedProfessionsQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'person' 
        AND request_type = 'profession' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedProfessionsResult = await pool.query(approvedProfessionsQuery);
    const approvedProfessions = approvedProfessionsResult.rows.map(row => row.requested_value);
      // Add hardcoded professions from person forms
    const hardcodedProfessions = [
      'Actor', 'Actriță', 'Regizor', 'Dramaturg', 'Scenograf', 'Coregraf', 
      'Compozitor', 'Director artistic', 'Director executiv', 'Critic teatral', 
      'Profesor', 'Traducător', 'Producător', 'Scenograf lumini', 'Scenograf sunet', 'Altele'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options
    let allProfessions = [...new Set([...existingProfessions, ...approvedProfessions, ...hardcodedProfessions])];
    const professions = allProfessions.sort();    // Get ALL countries from database - no restrictions
    let countries = [];
    
    try {
      // Get countries from persons table (nationality field)
      const nationalityQuery = `
        SELECT DISTINCT nationality as name
        FROM __person 
        WHERE nationality IS NOT NULL 
          AND nationality != '' 
          AND nationality != 'Unknown'
          AND LENGTH(TRIM(nationality)) > 1
        ORDER BY nationality
      `;
      const nationalityResult = await pool.query(nationalityQuery);
      const nationalityCountries = nationalityResult.rows.map(row => row.name);
      
      // Get countries from __country table
      const allCountriesQuery = `
        SELECT DISTINCT name 
        FROM __country 
        WHERE name IS NOT NULL AND name != ''
        ORDER BY name
      `;
      const allCountriesResult = await pool.query(allCountriesQuery);
      const allDbCountries = allCountriesResult.rows.map(row => row.name);
      
      // Get countries linked to persons via country_id
      const personCountriesQuery = `
        SELECT DISTINCT c.name 
        FROM __person p
        LEFT JOIN __country c ON p.country_id = c.id
        WHERE c.name IS NOT NULL AND c.name != ''
        ORDER BY c.name
      `;
      const personCountriesResult = await pool.query(personCountriesQuery);
      const personCountries = personCountriesResult.rows.map(row => row.name);
      
      // Combine all sources and remove duplicates
      countries = [...new Set([...nationalityCountries, ...allDbCountries, ...personCountries])].sort();
      
      console.log('✅ Got ALL countries from database (persons nationality + countries table + person links):', countries.length);
    } catch (error) {
      console.log('⚠️ Countries query failed, using fallback:', error.message);
      // Comprehensive fallback list
      countries = ['România', 'Germania', 'Franța', 'Italia', 'Austria', 'Ungaria', 'Bulgaria', 'Serbia', 'Marea Britanie', 'SUA', 'Spania', 'Rusia', 'Polonia', 'Cehia', 'Slovacia', 'Croația', 'Slovenia', 'Grecia', 'Turcia', 'Portugalia', 'Olanda', 'Belgia', 'Danemarca', 'Suedia', 'Norvegia', 'Finlanda', 'Elveția', 'Canada', 'Australia', 'Japonia', 'China', 'India', 'Brazilia', 'Argentina', 'Mexic', 'Chile', 'Peru', 'Columbia', 'Venezuela', 'Ecuador', 'Uruguay', 'Bolivia', 'Paraguay', 'Guyana', 'Suriname', 'Republica Moldova', 'Ucraina', 'Belarus', 'Lituania', 'Letonia', 'Estonia'];
    }
    
    console.log('✅ Person filter options:', {
      professions: professions.length,
      countries: countries.length
    });
    
    res.json({
      success: true,
      data: {
        professions,
        countries
      }
    });} catch (error) {
    console.error('❌ Error getting person filter options:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get person filter options' 
    });
  }
});

// Get qualifications for persons dropdown
router.get('/qualifications', async (req, res) => {
  try {
    console.log('🔍 Getting qualifications...');
    
    // Get qualifications from qualifier field (where it looks like a qualification rather than profession)
    const qualificationsQuery = `
      SELECT DISTINCT qualifier 
      FROM __person 
      WHERE qualifier IS NOT NULL AND qualifier != '' 
      AND (qualifier ILIKE '%principal%' 
           OR qualifier ILIKE '%secundar%' 
           OR qualifier ILIKE '%asistent%' 
           OR qualifier ILIKE '%artistic%' 
           OR qualifier ILIKE '%executiv%'
           OR qualifier ILIKE '%director%'
           OR qualifier ILIKE '%critic%'
           OR qualifier ILIKE '%profesor%'
           OR qualifier ILIKE '%specialist%'
           OR qualifier ILIKE '%expert%')
      ORDER BY qualifier
    `;
    const qualificationsResult = await pool.query(qualificationsQuery);
    const existingQualifications = qualificationsResult.rows.map(row => row.qualifier);
    
    // Get approved qualification vocabulary items
    const approvedQualificationsQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'person' 
        AND request_type = 'qualification' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedQualificationsResult = await pool.query(approvedQualificationsQuery);
    const approvedQualifications = approvedQualificationsResult.rows.map(row => row.requested_value);
      // Add hardcoded qualifications from person forms
    const hardcodedQualifications = [
      'Actor principal', 'Actor secundar', 'Regizor principal', 'Regizor asistent',
      'Dramaturg', 'Scenograf', 'Coregraf', 'Compozitor', 'Director artistic',
      'Director executiv', 'Critic teatral', 'Profesor', 'Traducător', 'Producător', 
      'Scenograf lumini', 'Scenograf sunet', 'Altele'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options  
    let allQualifications = [...new Set([...existingQualifications, ...approvedQualifications, ...hardcodedQualifications])];
    const qualifications = allQualifications.sort();
    
    console.log('✅ Qualifications loaded:', {
      qualifications: qualifications.length
    });
    
    res.json(qualifications);  } catch (error) {
    console.error('❌ Error getting qualifications:', error);
    res.status(500).json([]);
  }
});

// Get countries for dropdown
router.get('/countries', async (req, res) => {
  try {
    console.log('🔍 Getting countries for dropdown...');
      // Get countries from both nationality field and __country table
    const countriesQuery = `
      SELECT DISTINCT c.name as nationality
      FROM __country c
      INNER JOIN __person p ON p.country_id = c.id
      WHERE c.name IS NOT NULL AND c.name != ''
      UNION
      SELECT DISTINCT nationality 
      FROM __person 
      WHERE nationality IS NOT NULL 
        AND nationality != '' 
        AND nationality != 'Unknown'
        AND LENGTH(TRIM(nationality)) > 1
      UNION
      SELECT DISTINCT 'România' as nationality
      UNION
      SELECT DISTINCT 'Germania' as nationality
      UNION
      SELECT DISTINCT 'Franța' as nationality
      UNION
      SELECT DISTINCT 'Italia' as nationality
      UNION
      SELECT DISTINCT 'Spania' as nationality
      UNION
      SELECT DISTINCT 'Marea Britanie' as nationality
      UNION
      SELECT DISTINCT 'SUA' as nationality
      UNION
      SELECT DISTINCT 'Canada' as nationality
      UNION
      SELECT DISTINCT 'Rusia' as nationality
      UNION
      SELECT DISTINCT 'Ucraina' as nationality
      UNION
      SELECT DISTINCT 'Republica Moldova' as nationality
      UNION
      SELECT DISTINCT 'Ungaria' as nationality
      UNION
      SELECT DISTINCT 'Bulgaria' as nationality
      UNION
      SELECT DISTINCT 'Serbia' as nationality
      ORDER BY nationality
    `;
    const result = await pool.query(countriesQuery);
    const countries = result.rows.map(row => row.nationality);
    
    console.log('✅ Countries loaded:', countries.length, 'items');
    
    res.json(countries);
  } catch (error) {
    console.error('❌ Error getting countries:', error);
    res.status(500).json([
      'România', 'Franța', 'Germania', 'Italia', 'Spania', 
      'Marea Britanie', 'SUA', 'Canada', 'Rusia', 'Ucraina', 
      'Republica Moldova', 'Ungaria', 'Bulgaria', 'Serbia'
    ]);
  }
});

// Get professions for persons dropdown
router.get('/professions', async (req, res) => {
  try {
    console.log('🔍 Getting professions for dropdown...');
    
    // Get professions from qualifier field with better filtering
    const professionsQuery = `
      SELECT DISTINCT qualifier 
      FROM __person 
      WHERE qualifier IS NOT NULL 
        AND qualifier != '' 
        AND qualifier != 'Unknown'
        AND LENGTH(TRIM(qualifier)) > 2
      ORDER BY qualifier
    `;
    const professionsResult = await pool.query(professionsQuery);
    const existingProfessions = professionsResult.rows.map(row => row.qualifier);
      // Get approved profession vocabulary items
    const approvedProfessionsQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'person' 
        AND request_type = 'profession' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedProfessionsResult = await pool.query(approvedProfessionsQuery);
    const approvedProfessions = approvedProfessionsResult.rows.map(row => row.requested_value);
    
    // Combine existing and approved professions, removing duplicates
    let allProfessions = [...new Set([...existingProfessions, ...approvedProfessions])];
    
    // Add some default professions if the list is still empty
    if (allProfessions.length === 0) {
      allProfessions = [
        'Actor', 'Actriță', 'Regizor', 'Dramaturg', 'Scenograf', 'Coregraf', 
        'Compozitor', 'Director artistic', 'Director executiv', 'Critic teatral', 
        'Profesor', 'Traducător', 'Producător', 'Scenograf lumini', 'Scenograf sunet'
      ];
    }
    
    const professions = allProfessions.sort();
    
    console.log('✅ Professions loaded:', {
      professions: professions.length
    });
    
    res.json(professions);
  } catch (error) {
    console.error('❌ Error getting professions:', error);
    res.status(500).json([
      'Actor', 'Actriță', 'Regizor', 'Dramaturg', 'Scenograf', 'Coregraf', 
      'Compozitor', 'Director artistic', 'Director executiv', 'Critic teatral', 
      'Profesor', 'Traducător', 'Producător', 'Scenograf lumini', 'Scenograf sunet'
    ]);
  }
});

// ============= ASSOCIATION ENDPOINTS =============

// GET /productions/:id/persons - Get persons associated with a production
router.get('/productions/:id/persons', async (req, res) => {  try {
    const { id } = req.params;

    // Combined query to get both cast and performance data
    const query = `
      WITH cast_data AS (
        SELECT 
          p.id,
          p.first_name,
          p.last_name,
          p.qualifier,
          c.code as role,
          c.code as cast_role,
          p.qualifier as profession,
          'cast' as source_type
        FROM __cast c
        LEFT JOIN __person p ON c.performer_id = p.id
        WHERE c.production_id = $1
      ),
      performance_data AS (
        SELECT 
          p.id,
          p.first_name,
          p.last_name,
          p.qualifier,
          CASE 
            WHEN pf.rank = 1 THEN 'Author'
            WHEN pf.rank = 2 THEN 'Director'
            ELSE CONCAT('Performance Role ', pf.rank)
          END as role,
          CASE 
            WHEN pf.rank = 1 THEN 'Author'
            WHEN pf.rank = 2 THEN 'Director'
            ELSE CONCAT('Performance Role ', pf.rank)
          END as cast_role,          p.qualifier as profession,
          'performance' as source_type
        FROM __performance pf
        LEFT JOIN __person p ON pf.performer_id = p.id
        WHERE pf.production_id = $1
      ),
      combined_data AS (
        SELECT * FROM performance_data
        UNION ALL
        SELECT * FROM cast_data
        WHERE id NOT IN (SELECT id FROM performance_data WHERE id IS NOT NULL)
      )
      SELECT 
        id,
        first_name,
        last_name,
        qualifier,
        role,
        cast_role,
        profession,
        source_type
      FROM combined_data
      WHERE id IS NOT NULL
      ORDER BY 
        CASE 
          WHEN source_type = 'performance' THEN 0 
          ELSE 1 
        END,
        last_name, 
        first_name
    `;    const result = await pool.query(query, [id]);
    
    res.json({
      success: true,
      persons: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting persons for production:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get persons for production' 
    });
  }
});

// GET /productions/:id/works - Get works associated with a production
router.get('/productions/:id/works', async (req, res) => {
  try {
    const { id } = req.params;

    const query = `
      SELECT DISTINCT w.*
      FROM __work w
      JOIN __production p ON w.id = p.work_id
      WHERE p.id = $1
    `;

    const result = await pool.query(query, [id]);
    
    
    res.json({
      success: true,
      works: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting works for production:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get works for production' 
    });
  }
});

// GET /productions/:id/institutions - Get institutions associated with a production
router.get('/productions/:id/institutions', async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT DISTINCT i.*
      FROM __institution i
      JOIN __production p ON i.id = p.institution_id
      WHERE p.id = $1
    `;

    const result = await pool.query(query, [id]);
    
    
    res.json({
      success: true,
      institutions: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting institutions for production:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get institutions for production' 
    });
  }
});

// GET /persons/:id/productions - Get productions where a person appears
router.get('/persons/:id/productions', async (req, res) => {
  try {
    const { id } = req.params;    console.log('👤🎭 Getting productions for person:', id);

    const query = `
      SELECT DISTINCT 
        p.*,
        i.name as institution_name,
        c.character as character_name,
        c.rank as cast_rank
      FROM __production p
      JOIN __cast c ON p.id = c.production_id
      JOIN __person per ON c.performer_id = per.id
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE per.id = $1
      ORDER BY p.premiere_date DESC, p.title
    `;

    const result = await pool.query(query, [id]);
    
    
    res.json({
      success: true,
      productions: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting productions for person:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get productions for person' 
    });
  }
});

// GET /persons/:id/works - Get works associated with a person as author
router.get('/persons/:id/works', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('👤📚 Getting works for person:', id);

    const query = `
      SELECT DISTINCT 
        w.*,
        wc.name as category_name,
        wa.role as author_role
      FROM __work w
      JOIN __work_author wa ON w.id = wa.work_id
      LEFT JOIN __work_category wc ON w.category_id = wc.id
      WHERE wa.author_id = $1
      ORDER BY w.name_ro, w.name_original
    `;

    const result = await pool.query(query, [id]);
    
    
    res.json({
      success: true,
      works: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting works for person:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get works for person' 
    });
  }
});

// GET /institutions/:id/persons - Get persons associated with an institution
router.get('/institutions/:id/persons', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🏛️👥 Getting persons for institution:', id);

    // Enhanced query to include role information from cast and performance tables
    const query = `
      WITH person_roles AS (
        SELECT DISTINCT 
          p.*,
          CONCAT(p.first_name, ' ', p.last_name) as full_name,
          COUNT(DISTINCT prod.id) as productions_count,
          -- Collect roles from cast table
          ARRAY_AGG(DISTINCT CASE WHEN c.code IS NOT NULL AND c.code != '' THEN c.code END) 
            FILTER (WHERE c.code IS NOT NULL AND c.code != '') as cast_roles,
          -- Collect roles from performance table based on rank
          ARRAY_AGG(DISTINCT CASE 
            WHEN pf.rank = 1 THEN 'Autor'
            WHEN pf.rank = 2 THEN 'Regizor'
            WHEN pf.rank = 3 THEN 'Actor principal'
            WHEN pf.rank > 3 THEN 'Participant'
            ELSE NULL
          END) FILTER (WHERE pf.rank IS NOT NULL) as performance_roles,
          -- Determine primary role based on qualifier, profession, or most common cast role
          CASE 
            WHEN p.qualifier IS NOT NULL AND p.qualifier != '' THEN p.qualifier
            WHEN COUNT(CASE WHEN c.code ILIKE '%regizor%' OR c.code ILIKE '%director%' THEN 1 END) > 0 THEN 'Regizor'
            WHEN COUNT(CASE WHEN c.code ILIKE '%actor%' OR c.code ILIKE '%actriță%' THEN 1 END) > 0 THEN 'Actor'
            WHEN COUNT(CASE WHEN c.code ILIKE '%dramaturg%' OR c.code ILIKE '%autor%' THEN 1 END) > 0 THEN 'Dramaturg'
            WHEN COUNT(CASE WHEN c.code ILIKE '%scenograf%' THEN 1 END) > 0 THEN 'Scenograf'
            WHEN COUNT(CASE WHEN c.code ILIKE '%coregraf%' THEN 1 END) > 0 THEN 'Coregraf'
            ELSE 'Colaborator'
          END as primary_role
        FROM __person p
        JOIN __cast c ON p.id = c.performer_id
        JOIN __production prod ON c.production_id = prod.id
        LEFT JOIN __performance pf ON pf.performer_id = p.id AND pf.production_id = prod.id
        WHERE prod.institution_id = $1
        GROUP BY p.id, p.first_name, p.last_name, p.biography, p.birth_year, p.death_year, 
                 p.image_url, p.qualifier, p.country_id, p.other_names, p.sex, p.nationality
      )
      SELECT 
        *,
        -- Create a consolidated role description
        CASE 
          WHEN array_length(cast_roles, 1) > 0 AND array_length(performance_roles, 1) > 0 THEN
            CONCAT(primary_role, ' (', array_to_string(cast_roles || performance_roles, ', '), ')')
          WHEN array_length(cast_roles, 1) > 0 THEN
            CONCAT(primary_role, ' (', array_to_string(cast_roles, ', '), ')')
          WHEN array_length(performance_roles, 1) > 0 THEN
            CONCAT(primary_role, ' (', array_to_string(performance_roles, ', '), ')')
          ELSE primary_role
        END as role_description
      FROM person_roles
      ORDER BY 
        CASE primary_role
          WHEN 'Regizor' THEN 1
          WHEN 'Director artistic' THEN 2
          WHEN 'Dramaturg' THEN 3
          WHEN 'Actor' THEN 4
          WHEN 'Scenograf' THEN 5
          WHEN 'Coregraf' THEN 6
          ELSE 7
        END,
        last_name, first_name
    `;

    const result = await pool.query(query, [id]);
    
    console.log(`✅ Found ${result.rows.length} persons with roles for institution ${id}`);
    if (result.rows.length > 0) {
      console.log('🔍 Sample person with role:', {
        name: `${result.rows[0].first_name} ${result.rows[0].last_name}`,
        primary_role: result.rows[0].primary_role,
        role_description: result.rows[0].role_description,
        cast_roles: result.rows[0].cast_roles,
        performance_roles: result.rows[0].performance_roles
      });
    }
    
    res.json({
      success: true,
      persons: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting persons for institution:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get persons for institution' 
    });
  }
});

// GET /institutions/:id/productions - Get productions for an institution
router.get('/institutions/:id/productions', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🏛️🎭 Getting productions for institution:', id);

    const query = `
      SELECT p.*, i.name as institution_name
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE p.institution_id = $1
      ORDER BY p.premiere_date DESC, p.title
    `;

    const result = await pool.query(query, [id]);
    
    
    res.json({
      success: true,
      productions: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting productions for institution:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get productions for institution' 
    });
  }
});

// GET /institutions/:id/works - Get works performed by an institution
router.get('/institutions/:id/works', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🏛️📚 Getting works for institution:', id);

    const query = `
      SELECT DISTINCT w.*
      FROM __work w
      JOIN __production p ON w.id = p.work_id
      WHERE p.institution_id = $1
      ORDER BY w.name_ro, w.name_original
    `;

    const result = await pool.query(query, [id]);
    
    
    res.json({
      success: true,
      works: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting works for institution:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get works for institution' 
    });
  }
});

// GET /works/:id/productions - Get productions that performed a work
router.get('/works/:id/productions', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('📚🎭 Getting productions for work:', id);

    const query = `
      SELECT DISTINCT 
        p.*,
        i.name as institution_name
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE p.work_id = $1
      ORDER BY p.premiere_date DESC, p.title
    `;

    const result = await pool.query(query, [id]);
    
    console.log(`✅ Found ${result.rows.length} productions for work ${id}`);
    
    res.json({
      success: true,
      productions: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting productions for work:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get productions for work' 
    });
  }
});

// GET /works/:id/persons - Get persons associated with a work through productions
router.get('/works/:id/persons', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('📚👥 Getting persons for work:', id);    const query = `
      SELECT DISTINCT 
        p.*,
        CONCAT(p.first_name, ' ', p.last_name) as full_name,
        c.code as person_role,
        c.code as cast_role
      FROM __person p
      JOIN __cast c ON p.id = c.performer_id
      JOIN __production prod ON c.production_id = prod.id
      WHERE prod.work_id = $1
      ORDER BY p.last_name, p.first_name
    `;

    const result = await pool.query(query, [id]);
    
      res.json({
      success: true,
      persons: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting persons for work:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get persons for work' 
    });
  }
});

// ============= REVERSE ASSOCIATION ENDPOINTS FOR INSTITUTIONS =============

// GET /persons/:id/institutions - Get institutions where a person worked
router.get('/persons/:id/institutions', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('👤🏛️ Getting institutions for person:', id);    const query = `
      SELECT DISTINCT 
        i.*,
        COUNT(DISTINCT prod.id) as productions_count
      FROM __institution i
      JOIN __production prod ON i.id = prod.institution_id
      JOIN __cast c ON prod.id = c.production_id
      WHERE c.performer_id = $1
      GROUP BY i.id
      ORDER BY i.name
    `;

    const result = await pool.query(query, [id]);
    
    console.log(`✅ Found ${result.rows.length} institutions for person ${id}`);
    
    res.json({
      success: true,
      institutions: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting institutions for person:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get institutions for person' 
    });
  }
});

// GET /works/:id/institutions - Get institutions that performed a work
router.get('/works/:id/institutions', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('📚🏛️ Getting institutions for work:', id);    const query = `
      SELECT DISTINCT 
        i.*,
        COUNT(DISTINCT prod.id) as productions_count
      FROM __institution i
      JOIN __production prod ON i.id = prod.institution_id
      WHERE prod.work_id = $1
      GROUP BY i.id
      ORDER BY i.name
    `;

    const result = await pool.query(query, [id]);
    
    
    res.json({
      success: true,
      institutions: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting institutions for work:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get institutions for work' 
    });  }
});

// ============= HOMEPAGE SETTINGS =============

// Get homepage settings (public endpoint)
router.get('/homepage/settings', async (req, res) => {
  try {
    console.log('🏠 Public homepage settings requested');
    
    const result = await pool.query(`
      SELECT * FROM homepage_settings WHERE id = 1
    `);
    
    let settings;
    if (result.rows.length === 0) {
      // Return default settings if none exist
      settings = {
        id: 1,
        hero_background_image: '/assets/images/bg-hero.jpg',
        recent_section_title: 'Date noi introduse',
        show_latest_items: true
      };
    } else {
      settings = result.rows[0];
    }
      res.json({
      success: true,
      data: settings
    });
  } catch (error) {
    console.error('❌ Error fetching public homepage settings:', error);
    res.json({
      success: true,
      data: {
        id: 1,
        hero_background_image: '/assets/images/bg-hero.jpg',
        recent_section_title: 'Date noi introduse',
        show_latest_items: true,
        use_separate_pages: false
      }
    });
  }
});

// Get latest items for homepage (public endpoint)
router.get('/homepage/latest-items', async (req, res) => {
  try {
    console.log('🏠 Public latest items requested');
    const limit = parseInt(req.query.limit) || 6;
    
    // Get latest items from all entities
    const latestItemsQuery = `
      (
        SELECT 
          'person' as type,
          id,
          CONCAT(first_name, ' ', last_name) as title,
          COALESCE(SUBSTRING(biography, 1, 200), 'Persoană din domeniul teatral') as description,
          image_url,
          birth_year::text as date_info,
          'person' as entity_type,
          COALESCE(updated_at, created_at, NOW()) as sort_date
        FROM __person 
        WHERE first_name IS NOT NULL AND last_name IS NOT NULL
        ORDER BY COALESCE(updated_at, created_at, NOW()) DESC
        LIMIT ${Math.ceil(limit / 4)}
      )
      UNION ALL
      (
        SELECT 
          'production' as type,
          id,
          title,
          COALESCE(SUBSTRING(description, 1, 200), 'Producție teatrală') as description,
          image_url,
          premiere_date::text as date_info,
          'production' as entity_type,
          COALESCE(updated_at, created_at, premiere_date::timestamp, NOW()) as sort_date
        FROM __production 
        WHERE title IS NOT NULL
        ORDER BY COALESCE(updated_at, created_at, premiere_date::timestamp, NOW()) DESC
        LIMIT ${Math.ceil(limit / 4)}
      )
      UNION ALL
      (
        SELECT 
          'work' as type,
          id,
          title,
          COALESCE(SUBSTRING(description, 1, 200), 'Lucrare teatrală') as description,
          image_url,
          genre as date_info,
          'work' as entity_type,
          COALESCE(updated_at, created_at, NOW()) as sort_date
        FROM __work 
        WHERE title IS NOT NULL
        ORDER BY COALESCE(updated_at, created_at, NOW()) DESC
        LIMIT ${Math.ceil(limit / 4)}
      )
      UNION ALL
      (
        SELECT 
          'institution' as type,
          id,
          name as title,
          COALESCE(SUBSTRING(description, 1, 200), 'Instituție teatrală') as description,
          image_url,
          address as date_info,
          'institution' as entity_type,
          COALESCE(updated_at, created_at, NOW()) as sort_date
        FROM __institution 
        WHERE name IS NOT NULL
        ORDER BY COALESCE(updated_at, created_at, NOW()) DESC
        LIMIT ${Math.ceil(limit / 4)}
      )
      ORDER BY sort_date DESC
      LIMIT $1
    `;
    
    const result = await pool.query(latestItemsQuery, [limit]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Error fetching public latest items:', error);
    res.json({
      success: true,
      data: []
    });
  }
});

module.exports = router;
