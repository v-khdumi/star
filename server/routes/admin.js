const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const config = require('../config');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const multer = require('multer');
require('fs');
require('path');

const router = express.Router();

// Apply authentication middleware to all admin routes
router.use(authenticateToken);
router.use(requireAdmin);

// Debug middleware to log all admin routes and ensure required tables exist
router.use(async (req, res, next) => {
  console.log(`🔍 Admin route accessed: ${req.method} ${req.path} with params:`, req.params);
  
  // Ensure required tables exist on first admin access
  if (!router.tablesCreated) {
    try {
      console.log('🔧 Creating missing tables for admin functionality...');
      
      // First create form_fields table
      await pool.query(`
        CREATE TABLE IF NOT EXISTS form_fields (
          id SERIAL PRIMARY KEY,
          entity_type VARCHAR(50) NOT NULL,
          field_id VARCHAR(100) NOT NULL,
          label VARCHAR(200) NOT NULL,
          field_type VARCHAR(50) NOT NULL DEFAULT 'text',
          required BOOLEAN DEFAULT FALSE,
          editable BOOLEAN DEFAULT TRUE,
          custom BOOLEAN DEFAULT TRUE,
          options JSONB,
          display_order INTEGER DEFAULT 0,
          is_active BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(entity_type, field_id)
        )
      `);
      console.log('✅ form_fields table created');
      
      // Create form_field_values table
      await pool.query(`
        CREATE TABLE IF NOT EXISTS form_field_values (
          id SERIAL PRIMARY KEY,
          entity_type VARCHAR(50) NOT NULL,
          entity_id INTEGER NOT NULL,
          field_id INTEGER NOT NULL REFERENCES form_fields(id) ON DELETE CASCADE,
          field_value TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(entity_type, entity_id, field_id)
        )
      `);
      console.log('✅ form_field_values table created');
      
      // Create blog_categories table
      await pool.query(`
        CREATE TABLE IF NOT EXISTS blog_categories (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL UNIQUE,
          slug VARCHAR(255) NOT NULL UNIQUE,
          description TEXT,
          color VARCHAR(7) DEFAULT '#3B82F6',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✅ blog_categories table created');
      
      // Create blog_posts table
      await pool.query(`
        CREATE TABLE IF NOT EXISTS blog_posts (
          id SERIAL PRIMARY KEY,
          title VARCHAR(500) NOT NULL,
          slug VARCHAR(500) NOT NULL UNIQUE,
          excerpt TEXT,
          content TEXT NOT NULL,
          featured_image VARCHAR(500),
          category_id INTEGER REFERENCES blog_categories(id) ON DELETE SET NULL,
          author_id INTEGER REFERENCES __users(id) ON DELETE SET NULL,
          status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
          is_featured BOOLEAN DEFAULT FALSE,
          tags TEXT[],
          view_count INTEGER DEFAULT 0,
          published_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);      console.log('✅ blog_posts table created');
      
      // Create blog_post_images table - check if it exists first
      const tableExistsResult = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'blog_post_images'
        )
      `);
      
      if (!tableExistsResult.rows[0].exists) {
        try {
          await pool.query(`
            CREATE TABLE blog_post_images (
              id SERIAL PRIMARY KEY,
              blog_post_id INTEGER NOT NULL,
              image_id VARCHAR(36) NOT NULL,
              title VARCHAR(255),
              description TEXT,
              rank INTEGER DEFAULT 0,
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              FOREIGN KEY (blog_post_id) REFERENCES blog_posts(id) ON DELETE CASCADE
            )
          `);
          console.log('✅ blog_post_images table created');
        } catch (err) {
          console.warn('⚠️ Could not create blog_post_images table (this is OK if it already exists):', err.message);
        }
      } else {
        console.log('ℹ️ blog_post_images table already exists, skipping...');
      }
      
      // Insert default blog category
      await pool.query(`
        INSERT INTO blog_categories (name, slug, description, color)
        VALUES ('General', 'general', 'Articole generale despre teatru și cultură', '#3B82F6')
        ON CONFLICT (slug) DO NOTHING
      `);
      console.log('✅ Default blog category inserted');
      
      console.log('✅ All admin tables created successfully');
      router.tablesCreated = true;
    } catch (error) {
      console.error('❌ Error creating admin tables:', error);
      console.error('❌ Error details:', {
        message: error.message,
        code: error.code,
        detail: error.detail
      });
    }
  }
  
  next();
});

// Configure multer for file uploads
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});


// ============= DASHBOARD STATISTICS =============

// Get dashboard statistics
router.get('/dashboard/stats', async (req, res) => {
  try {
    console.log('📊 Admin dashboard stats requested by user:', req.user?.email);
    console.log('🔍 Executing admin dashboard stats query...');
    
    // Test basic database connectivity first
    console.log('🔍 Testing database connection...');
    const testQuery = 'SELECT 1 as test';
    await pool.query(testQuery);
    console.log('✅ Database connection successful');
    
    // Get basic stats with individual queries to isolate any issues
    let stats = {};
    
    // User statistics
    try {
      const usersResult = await pool.query('SELECT COUNT(*) as count FROM __users');
      stats.total_users = usersResult.rows[0].count;
      console.log('✅ Users count:', stats.total_users);
    } catch (error) {
      console.log('❌ Error counting users:', error.message);
      stats.total_users = 0;
    }
    
    try {
      const activeUsersResult = await pool.query("SELECT COUNT(*) as count FROM __users WHERE status = 'active'");
      stats.active_users = activeUsersResult.rows[0].count;
      console.log('✅ Active users count:', stats.active_users);
    } catch (error) {
      console.log('❌ Error counting active users:', error.message);
      stats.active_users = 0;
    }
    
    try {
      const pendingUsersResult = await pool.query("SELECT COUNT(*) as count FROM __users WHERE status = 'pending'");
      stats.pending_users = pendingUsersResult.rows[0].count;
      console.log('✅ Pending users count:', stats.pending_users);
    } catch (error) {
      console.log('❌ Error counting pending users:', error.message);
      stats.pending_users = 0;
    }
    
    // Content statistics
    try {
      const institutionsResult = await pool.query('SELECT COUNT(*) as count FROM __institution');
      stats.total_institutions = institutionsResult.rows[0].count;
      console.log('✅ Institutions count:', stats.total_institutions);
    } catch (error) {
      console.log('❌ Error counting institutions:', error.message);
      stats.total_institutions = 0;
    }
    
    try {
      const personsResult = await pool.query('SELECT COUNT(*) as count FROM __person');
      stats.total_persons = personsResult.rows[0].count;
      console.log('✅ Persons count:', stats.total_persons);
    } catch (error) {
      console.log('❌ Error counting persons:', error.message);
      stats.total_persons = 0;
    }
    
    try {
      const productionsResult = await pool.query('SELECT COUNT(*) as count FROM __production');
      stats.total_productions = productionsResult.rows[0].count;
      console.log('✅ Productions count:', stats.total_productions);
    } catch (error) {
      console.log('❌ Error counting productions:', error.message);
      stats.total_productions = 0;
    }
    
    try {
      const worksResult = await pool.query('SELECT COUNT(*) as count FROM __work');
      stats.total_works = worksResult.rows[0].count;
      console.log('✅ Works count:', stats.total_works);
    } catch (error) {
      console.log('❌ Error counting works:', error.message);
      stats.total_works = 0;
    }
    
    const responseData = {
      success: true,
      data: {
        users: {
          total: parseInt(stats.total_users || 0),
          active: parseInt(stats.active_users || 0),
          pending: parseInt(stats.pending_users || 0),
          admins: 0, // Will implement later with proper role handling
          editors: 0 // Will implement later with proper role handling
        },
        institutions: {
          total: parseInt(stats.total_institutions || 0)
        },
        content: {
          persons: parseInt(stats.total_persons || 0),
          productions: parseInt(stats.total_productions || 0),
          works: parseInt(stats.total_works || 0),
          total: (parseInt(stats.total_persons || 0)) + (parseInt(stats.total_productions || 0)) + (parseInt(stats.total_works || 0))
        },
        completeness: {
          personsWithMissingInfo: 0,
          institutionsWithMissingInfo: 0,
          productionsWithMissingInfo: 0,
          worksWithMissingInfo: 0
        },
        recent: {
          newUsers: 0,
          newPersons: 0,
          newInstitutions: 0,
          newProductions: 0,
          newWorks: 0,
          newContent: 0
        }
      }
    };
    
    console.log('📊 Sending admin stats response:', responseData);
    res.json(responseData);
  } catch (error) {
    console.error('❌ Error fetching dashboard stats:', error);
    console.error('❌ Error message:', error.message);
    console.error('❌ Error code:', error.code);
    console.error('❌ Error stack:', error.stack);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch dashboard statistics',
      details: error.message 
    });
  }
});

// Get data completeness metrics
router.get('/dashboard/completeness', async (req, res) => {
  try {    const completenessQuery = `
      SELECT 
        'persons' as type,
        COUNT(*) as total,
        COUNT(CASE WHEN biography IS NULL OR biography = '' THEN 1 END) as missing_description,
        COUNT(CASE WHEN image_url IS NULL OR image_url = '' THEN 1 END) as missing_image,
        COUNT(CASE WHEN birth_year IS NULL THEN 1 END) as missing_birth_date
      FROM __person
      UNION ALL
      SELECT 
        'productions' as type,
        COUNT(*) as total,
        COUNT(CASE WHEN description IS NULL OR description = '' THEN 1 END) as missing_description,
        COUNT(CASE WHEN image_url IS NULL OR image_url = '' THEN 1 END) as missing_image,
        COUNT(CASE WHEN premiere_date IS NULL THEN 1 END) as missing_premiere_date
      FROM __production
      UNION ALL
      SELECT 
        'works' as type,
        COUNT(*) as total,
        COUNT(CASE WHEN description IS NULL OR description = '' THEN 1 END) as missing_description,
        COUNT(CASE WHEN image_url IS NULL OR image_url = '' THEN 1 END) as missing_image,
        COUNT(CASE WHEN created_at IS NULL THEN 1 END) as missing_creation_date
      FROM __work
    `;
    
    const result = await pool.query(completenessQuery);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching data completeness:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch data completeness' });
  }
});

// ============= AI SETTINGS MANAGEMENT =============

// Get AI settings
router.get('/ai/settings', async (req, res) => {
  try {
    console.log('🤖 Getting AI settings for admin user:', req.user?.email);
    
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
        model VARCHAR(255) DEFAULT 'gpt-4o-mini',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_by UUID REFERENCES __users(id)
      )
    `;
    
    await pool.query(createTableQuery);
    
    // Get current AI settings
    let settingsResult = await pool.query('SELECT * FROM ai_settings ORDER BY id DESC LIMIT 1');
    
    if (settingsResult.rows.length === 0) {
      // Create default settings
      await pool.query(`
        INSERT INTO ai_settings (enabled, max_tokens, temperature, chat_enabled, page_enabled, search_enabled, model, updated_by)
        VALUES (true, 1500, 0.7, true, true, true, 'gpt-4o-mini', $1)
      `, [req.user.id]);
      settingsResult = await pool.query('SELECT * FROM ai_settings ORDER BY id DESC LIMIT 1');
    }
    
    const settings = settingsResult.rows[0];
    
    // Get model from environment variables if available
    const environmentModel = process.env.AZURE_OPENAI_MODEL || process.env.OPENAI_MODEL || '';
    
    console.log('🤖 AI settings response:', {
      enabled: settings.enabled,
      maxTokens: settings.max_tokens,
      temperature: parseFloat(settings.temperature),
      chatEnabled: settings.chat_enabled,
      pageEnabled: settings.page_enabled,
      searchEnabled: settings.search_enabled,
      environmentModel
    });
    
    res.json({
      success: true,
      data: {
        enabled: settings.enabled,
        maxTokens: settings.max_tokens,
        temperature: parseFloat(settings.temperature),
        chatEnabled: settings.chat_enabled,
        pageEnabled: settings.page_enabled,
        searchEnabled: settings.search_enabled,
        model: settings.model,
        environmentModel: environmentModel
      }
    });
  } catch (error) {
    console.error('❌ Error getting AI settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get AI settings'
    });
  }
});

// Update AI settings
router.put('/ai/settings', async (req, res) => {
  try {
    console.log('🤖 Updating AI settings for user:', req.user?.email);
    console.log('🔍 Received settings:', req.body);
    
    const { 
      enabled, 
      maxTokens, 
      temperature, 
      chatEnabled, 
      pageEnabled, 
      searchEnabled,
      model 
    } = req.body;
    
    // Validate inputs
    if (typeof enabled !== 'boolean') {
      return res.status(400).json({
        success: false,
        error: 'enabled must be a boolean'
      });
    }
    
    const validMaxTokens = parseInt(maxTokens) || 1500;
    const validTemperature = parseFloat(temperature) || 0.7;
    
    if (validMaxTokens < 1 || validMaxTokens > 4000) {
      return res.status(400).json({
        success: false,
        error: 'maxTokens must be between 1 and 4000'
      });
    }
    
    if (validTemperature < 0 || validTemperature > 2) {
      return res.status(400).json({
        success: false,
        error: 'temperature must be between 0 and 2'
      });    }
    
    // Update settings in database using a more robust approach
    console.log('🔧 DEBUG: Attempting to update AI settings with values:', {
      enabled,
      maxTokens: validMaxTokens,
      temperature: validTemperature,
      chatEnabled: chatEnabled !== undefined ? chatEnabled : true,
      pageEnabled: pageEnabled !== undefined ? pageEnabled : true,
      searchEnabled: searchEnabled !== undefined ? searchEnabled : true,
      model: model || 'gpt-4o-mini',
      userId: req.user.id
    });
    
    // First, check if a settings record exists
    const existingSettings = await pool.query('SELECT id FROM ai_settings ORDER BY id DESC LIMIT 1');;
    
    let result;
    if (existingSettings.rows.length > 0) {
      // Update existing record
      const settingsId = existingSettings.rows[0].id;      result = await pool.query(`
        UPDATE ai_settings 
        SET enabled = $1, 
            max_tokens = $2, 
            temperature = $3, 
            chat_enabled = $4, 
            page_enabled = $5, 
            search_enabled = $6, 
            model = $7
        WHERE id = $8
        RETURNING *
      `, [
        enabled,
        validMaxTokens,
        validTemperature,
        chatEnabled !== undefined ? chatEnabled : true,
        pageEnabled !== undefined ? pageEnabled : true,
        searchEnabled !== undefined ? searchEnabled : true,
        model || 'gpt-4o-mini',
        settingsId
      ]);
    } else {      // Insert new record
      result = await pool.query(`
        INSERT INTO ai_settings (enabled, max_tokens, temperature, chat_enabled, page_enabled, search_enabled, model)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *
      `, [
        enabled,
        validMaxTokens,
        validTemperature,
        chatEnabled !== undefined ? chatEnabled : true,
        pageEnabled !== undefined ? pageEnabled : true,
        searchEnabled !== undefined ? searchEnabled : true,
        model || 'gpt-4o-mini'
      ]);
    }
    
    console.log('✅ AI settings updated:', result.rows[0]);
    
    res.json({
      success: true,
      data: {
        enabled: result.rows[0].enabled,
        maxTokens: result.rows[0].max_tokens,
        temperature: parseFloat(result.rows[0].temperature),
        chatEnabled: result.rows[0].chat_enabled,
        pageEnabled: result.rows[0].page_enabled,
        searchEnabled: result.rows[0].search_enabled,
        model: result.rows[0].model
      },
      message: 'AI settings updated successfully'
    });
  } catch (error) {
    console.error('❌ Error updating AI settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update AI settings'
    });
  }
});

// ============= USER MANAGEMENT =============

// Get all users with enhanced filtering
router.get('/users', async (req, res) => {
  try {
    console.log('🔍 Admin users endpoint called with query:', req.query);
    const { page = 1, limit = 50, search, status, role, institution_id } = req.query;
    const offset = (page - 1) * limit;
    
    console.log('🔍 Parsed parameters:', {
      page, limit, search, status, role, institution_id, offset
    });// First, get users without the problematic JOIN to avoid UUID vs integer type error
    let query = `
      SELECT u.*
      FROM __users u
      WHERE 1=1
    `;
    
    const params = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND (u.first_name ILIKE $${paramIndex} OR u.last_name ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }    if (status && status !== 'all') {
      query += ` AND u.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (institution_id) {
      query += ` AND u.institution_id = $${paramIndex}`;
      params.push(institution_id);
      paramIndex++;
    }    query += ` ORDER BY u.last_access DESC NULLS LAST LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    console.log('Executing users query:', query);
    console.log('With params:', params);

    const result = await pool.query(query, params);
    console.log('Users query result count:', result.rows.length);    // Now get roles and institution names for each user separately with proper type handling
    const usersWithRoles = await Promise.all(result.rows.map(async (user) => {
      let role_name = null;
      let institution_name = null;

      // Fetch role name
      if (user.role) {
        try {
          // Try UUID format first
          const roleResult = await pool.query(
            'SELECT name FROM __roles WHERE id = $1',
            [user.role]
          );
          
          if (roleResult.rows.length > 0) {
            role_name = roleResult.rows[0].name;
          } else if (!isNaN(user.role)) {
            // If no result and role looks like a number, try casting
            const roleResultInt = await pool.query(
              'SELECT name FROM __roles WHERE id = $1::integer',
              [user.role]
            );
            
            if (roleResultInt.rows.length > 0) {
              role_name = roleResultInt.rows[0].name;
            }
          }
        } catch (error) {
          console.error('Error fetching role for user:', user.id, error.message);
        }
      }

      // Fetch institution name
      if (user.institution_id) {
        try {
          // Try with institution_id as-is first
          const instResult = await pool.query(
            'SELECT name FROM __institution WHERE id = $1',
            [user.institution_id]
          );
          
          if (instResult.rows.length > 0) {
            institution_name = instResult.rows[0].name;
          } else {
            // If institution_id is UUID and id is integer, try casting
            if (user.institution_id.length === 36) { // UUID length
              const instResultCast = await pool.query(
                'SELECT name FROM __institution WHERE id = $1::integer',
                [user.institution_id]
              );
              
              if (instResultCast.rows.length > 0) {
                institution_name = instResultCast.rows[0].name;
              }
            }
          }
        } catch (error) {
          console.error('Error fetching institution for user:', user.id, error.message);
        }
      }

      return { 
        ...user, 
        role_name, 
        institution_name 
      };
    }));    // Filter by role if specified
    let filteredUsers = usersWithRoles;
    if (role && role !== 'all') {
      console.log('🔍 Filtering by role:', role);
      console.log('🔍 Available role_names in users:', [...new Set(usersWithRoles.map(u => u.role_name))]);
      
      if (role === 'admin') {
        // Admin filter - match both Administrator and admin roles
        filteredUsers = usersWithRoles.filter(user => 
          ['Administrator', 'admin'].includes(user.role_name)
        );
      } else if (role === 'editor') {
        // Editor filter - match editor role
        filteredUsers = usersWithRoles.filter(user => 
          user.role_name === 'editor'
        );
      } else {
        // Exact match for other roles
        filteredUsers = usersWithRoles.filter(user => user.role_name === role);
      }
      
      console.log('🔍 After role filtering:', filteredUsers.length, 'users');
    }

    // Get total count with same filters (without role filter to avoid JOIN)
    let countQuery = `
      SELECT COUNT(*) 
      FROM __users u
      WHERE 1=1
    `;
    const countParams = [];
    let countParamIndex = 1;

    if (search) {
      countQuery += ` AND (u.first_name ILIKE $${countParamIndex} OR u.last_name ILIKE $${countParamIndex} OR u.email ILIKE $${countParamIndex})`;
      countParams.push(`%${search}%`);
      countParamIndex++;
    }    if (status && status !== 'all') {
      countQuery += ` AND u.status = $${countParamIndex}`;
      countParams.push(status);
      countParamIndex++;
    }

    if (institution_id) {
      countQuery += ` AND u.institution_id = $${countParamIndex}`;
      countParams.push(institution_id);
      countParamIndex++;
    }

    console.log('Executing count query:', countQuery);
    console.log('With count params:', countParams);

    const countResult = await pool.query(countQuery, countParams);
    let totalCount = parseInt(countResult.rows[0].count);
      // If role filter was applied, adjust the total count
    if (role && role !== 'all') {
      totalCount = filteredUsers.length;
    }

    console.log('Total count:', totalCount);
    console.log('Filtered users count:', filteredUsers.length);

    res.json({
      success: true,
      data: filteredUsers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch users' });
  }
});

// Create new editor
router.post('/users/editor', async (req, res) => {
  try {
    const { email, first_name, last_name, institution_id, auto_approve = false } = req.body;

    if (!email || !first_name || !last_name || !institution_id) {
      return res.status(400).json({ 
        success: false, 
        error: 'Email, first name, last name, and institution are required' 
      });
    }

    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT id FROM __users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({ 
        success: false, 
        error: 'A user with this email already exists' 
      });
    }

    // Get editor role ID
    const roleResult = await pool.query(
      'SELECT id FROM __roles WHERE name = $1',
      ['editor']
    );

    if (roleResult.rows.length === 0) {
      return res.status(500).json({ 
        success: false, 
        error: 'editor role not found' 
      });
    }    const editorRoleId = roleResult.rows[0].id;
    const status = auto_approve ? 'active' : 'pending';

    // Generate a temporary password for the new editor
    const crypto = require('crypto');
    const tempPassword = crypto.randomBytes(8).toString('hex'); // 16 character temporary password
    
    // Hash the password
    const hashedPassword = await bcrypt.hash(tempPassword, config.BCRYPT_SALT_ROUNDS || 12);
    
    console.log(`🔑 Generated temporary password for ${email}: ${tempPassword}`);    // Create the user with hashed password
    const userResult = await pool.query(`
      INSERT INTO __users 
      (email, password, first_name, last_name, role, institution_id, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, email, first_name, last_name, role, institution_id, status, created_at
    `, [email, hashedPassword, first_name, last_name, editorRoleId, institution_id, status]);res.json({
      success: true,
      data: {
        ...userResult.rows[0],
        temporaryPassword: tempPassword // Include temp password in response for admin to share
      },
      message: auto_approve ? 'Editor created and approved' : 'Editor created, pending approval'
    });
  } catch (error) {
    console.error('Error creating editor:', error);
    res.status(500).json({ success: false, error: 'Failed to create editor' });
  }
});

// Create new administrator
router.post('/users/admin', async (req, res) => {
  try {
    const { email, first_name, last_name, auto_approve = true } = req.body; // Admins are usually auto-approved

    if (!email || !first_name || !last_name) {
      return res.status(400).json({ 
        success: false, 
        error: 'Email, first name, and last name are required' 
      });
    }

    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT id FROM __users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({ 
        success: false, 
        error: 'A user with this email already exists' 
      });
    }

    // Get Administrator role ID
    const roleResult = await pool.query(
      'SELECT id FROM __roles WHERE name = $1',
      ['Administrator']
    );

    if (roleResult.rows.length === 0) {
      return res.status(500).json({ 
        success: false, 
        error: 'Administrator role not found' 
      });
    }    const adminRoleId = roleResult.rows[0].id;
    const status = auto_approve ? 'active' : 'pending';

    // Generate a temporary password for the new administrator
    const crypto = require('crypto');
    const tempPassword = crypto.randomBytes(8).toString('hex'); // 16 character temporary password
    
    // Hash the password
    const hashedPassword = await bcrypt.hash(tempPassword, config.BCRYPT_SALT_ROUNDS || 12);
    
    console.log(`🔑 Generated temporary password for ${email}: ${tempPassword}`);

    // Create the user with hashed password
    const userResult = await pool.query(`
      INSERT INTO __users 
      (email, password, first_name, last_name, role, status)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, email, first_name, last_name, role, status, created_at
    `, [email, hashedPassword, first_name, last_name, adminRoleId, status]);    res.json({
      success: true,
      data: {
        ...userResult.rows[0],
        temporaryPassword: tempPassword // Include temp password in response for admin to share
      },
      message: auto_approve ? 'Administrator created and approved' : 'Administrator created, pending approval'
    });
  } catch (error) {
    console.error('Error creating administrator:', error);
    res.status(500).json({ success: false, error: 'Failed to create administrator' });
  }
});

// Approve user
router.post('/users/:userId/approve', async (req, res) => {
  try {
    const { userId } = req.params;
    const { institution_id } = req.body;

    let updateQuery = 'UPDATE __users SET status = $1';
    let params = ['active'];
    let paramIndex = 2;

    if (institution_id) {
      updateQuery += `, institution_id = $${paramIndex}`;
      params.push(institution_id);
      paramIndex++;
    }

    updateQuery += ` WHERE id = $${paramIndex} RETURNING *`;
    params.push(userId);

    const result = await pool.query(updateQuery, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'User approved successfully'
    });
  } catch (error) {
    console.error('Error approving user:', error);
    res.status(500).json({ success: false, error: 'Failed to approve user' });
  }
});

// Reject user
router.post('/users/:userId/reject', async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;
    console.log('Rejecting user with reason:', reason);

    const result = await pool.query(`
      UPDATE __users 
      SET status = 'rejected' 
      WHERE id = $1 
      RETURNING *
    `, [userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    // TODO: Send rejection email with reason

    res.json({
      success: true,
      data: result.rows[0],
      message: 'User rejected successfully'
    });
  } catch (error) {
    console.error('Error rejecting user:', error);
    res.status(500).json({ success: false, error: 'Failed to reject user' });
  }
});

// Toggle user status (activate/deactivate)
router.post('/users/:userId/toggle-status', async (req, res) => {
  try {
    const { userId } = req.params;
    const { active } = req.body;

    const newStatus = active ? 'active' : 'inactive';

    const result = await pool.query(`
      UPDATE __users 
      SET status = $1 
      WHERE id = $2 
      RETURNING *
    `, [newStatus, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: `User ${active ? 'activated' : 'deactivated'} successfully`
    });
  } catch (error) {
    console.error('Error toggling user status:', error);
    res.status(500).json({ success: false, error: 'Failed to update user status' });
  }
});

// Reset user password with temporary password
router.post('/users/:userId/reset-password', async (req, res) => {
  try {
    const { userId } = req.params;
    
    console.log(`🔄 Password reset requested for user ID: ${userId} by admin: ${req.user?.email}`);

    // Check if user exists
    const userCheck = await pool.query('SELECT email, first_name, last_name FROM __users WHERE id = $1', [userId]);
    
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'User not found' 
      });
    }    const user = userCheck.rows[0];
    
    // Get initial admin email from environment
    const initialAdminEmail = process.env.DEFAULT_ADMIN_EMAIL || 'test@admin.com';
    
    // Prevent password reset for initial admin user
    if (user.email === initialAdminEmail) {
      return res.status(403).json({ 
        success: false, 
        error: 'Cannot reset password for the initial administrator user for security reasons' 
      });
    }

    // Generate a new temporary password
    const crypto = require('crypto');
    const newTempPassword = crypto.randomBytes(8).toString('hex'); // 16 character temporary password
    
    // Hash the new password
    const hashedPassword = await bcrypt.hash(newTempPassword, config.BCRYPT_SALT_ROUNDS || 12);
    
    console.log(`🔑 Generated new temporary password for ${user.email}: ${newTempPassword}`);

    // Update the user's password
    const result = await pool.query(`
      UPDATE __users 
      SET password = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 
      RETURNING id, email, first_name, last_name, status
    `, [hashedPassword, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }    res.json({
      success: true,
      data: {
        ...result.rows[0],
        temporaryPassword: newTempPassword // Include temp password in response for admin
      },
      message: 'Password reset successfully. User must change password at next login.'
    });
  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json({ success: false, error: 'Failed to reset password' });
  }
});

// Delete user
router.delete('/users/:userId', async (req, res) => {
  console.log(`🎯 DELETE /users/:userId route triggered for userId: ${req.params.userId}`);
  try {
    const { userId } = req.params;
    
    console.log(`🗑️ User deletion requested for user ID: ${userId} by admin: ${req.user?.email}`);

    // Check if user exists and get role information
    const userCheck = await pool.query(`
      SELECT u.*, r.name as role_name 
      FROM __users u
      LEFT JOIN __roles r ON u.role = r.id
      WHERE u.id = $1
    `, [userId]);
    
    if (userCheck.rows.length === 0) {
      console.log(`❌ User with ID ${userId} not found in database`);
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const user = userCheck.rows[0];
    console.log(`👤 Found user: ${user.email} with role: ${user.role_name}`);
      // Get initial admin email from environment
    const initialAdminEmail = process.env.DEFAULT_ADMIN_EMAIL || 'test@admin.com';
    const currentUserEmail = req.user?.email;
    
    console.log(`🔍 Permission check - Current user: ${currentUserEmail}, Initial admin: ${initialAdminEmail}, Target user: ${user.email}`);
    
    // Prevent deletion of initial admin user from environment variables
    if (user.email === initialAdminEmail) {
      console.log(`🚫 Cannot delete initial admin user: ${user.email}`);
      return res.status(403).json({ 
        success: false, 
        error: 'Cannot delete the initial administrator user for security reasons' 
      });
    }
    
    // Only allow main admin to delete other administrators
    if (user.role_name === 'Administrator' && currentUserEmail !== initialAdminEmail) {
      console.log(`🚫 Only main admin can delete other administrators: ${user.email}`);
      return res.status(403).json({ 
        success: false, 
        error: 'Only the main administrator can delete other administrator accounts' 
      });
    }

    // Delete the user
    const deleteResult = await pool.query(`
      DELETE FROM __users 
      WHERE id = $1 
      RETURNING id, email, first_name, last_name, role, status
    `, [userId]);

    if (deleteResult.rows.length === 0) {
      return res.status(500).json({ success: false, error: 'Failed to delete user' });
    }

    console.log(`✅ User deleted successfully: ${deleteResult.rows[0].email}`);

    res.json({
      success: true,
      data: {
        ...deleteResult.rows[0],
        role_name: user.role_name  // Include the role name from our earlier query
      },
      message: 'User deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ success: false, error: 'Failed to delete user' });
  }
});

// ============= REGISTRATION LINKS MANAGEMENT =============

// Get all registration links
router.get('/registration-links', async (req, res) => {
  try {    // Auto-create table if it doesn't exist
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS registration_links (
          id SERIAL PRIMARY KEY,
          token VARCHAR(64) UNIQUE NOT NULL,
          description TEXT NOT NULL,
          role VARCHAR(20) DEFAULT 'editor' NOT NULL,
          institution_id INTEGER,
          expires_at TIMESTAMP NULL,
          max_uses INTEGER DEFAULT NULL,
          current_uses INTEGER DEFAULT 0,
          is_active BOOLEAN DEFAULT true,
          created_by INTEGER,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
      );
    `;
    
    await pool.query(createTableSQL);    
    // Update existing table if needed - change created_by type to UUID
    try {
      await pool.query('ALTER TABLE registration_links ALTER COLUMN created_by TYPE INTEGER USING created_by::text::integer');
    } catch (alterError) {
      // If column doesn't exist or conversion fails, add it as UUID
      try {
        await pool.query('ALTER TABLE registration_links ADD COLUMN IF NOT EXISTS created_by INTEGER');
      } catch (addError) {
        console.log('Column handling completed');
      }
    }
    
    // Add role column if it doesn't exist
    try {
      await pool.query('ALTER TABLE registration_links ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT \'editor\' NOT NULL');
    } catch (roleError) {
      console.log('Role column handling completed');
    }
    
    // Create indexes if they don't exist
    await pool.query('CREATE INDEX IF NOT EXISTS idx_registration_links_token ON registration_links(token)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_registration_links_institution ON registration_links(institution_id)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_registration_links_active ON registration_links(is_active)');
    
    // Add institution_id to directus_users if not exists
    await pool.query('ALTER TABLE __users ADD COLUMN IF NOT EXISTS institution_id INTEGER');
    
    console.log('✅ Registration links table setup completed');
      const query = `
      SELECT rl.*, 
             CASE WHEN rl.is_active = true THEN 'active' ELSE 'inactive' END as status,
             i.name as institution_name, 
             u.first_name || ' ' || u.last_name as created_by_name
      FROM registration_links rl
      LEFT JOIN __institution i ON rl.institution_id = i.id
      LEFT JOIN __users u ON rl.created_by = u.id
      ORDER BY rl.created_at DESC
    `;
    
    const result = await pool.query(query);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching registration links:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch registration links' });
  }
});

// Create registration link
router.post('/registration-links', async (req, res) => {
  try {
    console.log('📝 Creating registration link with data:', req.body);
    console.log('👤 Created by user:', req.user?.id);
    
    const { description, institution_id, expires_at, max_uses, role } = req.body;
    const created_by = req.user.id;    if (!institution_id || !role) {
      console.log('❌ Validation failed - missing required fields:', {
        institution_id: !!institution_id,
        role: !!role
      });
      return res.status(400).json({ 
        success: false, 
        error: 'Institution and role are required' 
      });
    }
    
    // Validate role
    if (!['editor', 'admin'].includes(role)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid role. Must be either "editor" or "admin"' 
      });
    }console.log('✅ Validation passed, generating token...');

    // Generate unique token
    const crypto = require('crypto');
    const token = crypto.randomBytes(32).toString('hex');
      console.log('🔑 Generated token:', token);
    console.log('💾 Inserting into database with params:', [token, description || `Link for ${role}`, role || 'editor', institution_id, expires_at, max_uses, created_by]);const result = await pool.query(`
      INSERT INTO registration_links 
      (token, description, role, institution_id, expires_at, max_uses, created_by, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
      RETURNING *
    `, [token, description || `Link for ${role}`, role || 'editor', institution_id, expires_at, max_uses, created_by]);

    console.log('✅ Registration link created successfully:', result.rows[0]);

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Registration link created successfully'
    });
  } catch (error) {
    console.error('Error creating registration link:', error);
    res.status(500).json({ success: false, error: 'Failed to create registration link' });
  }
});

// Deactivate registration link
router.post('/registration-links/:linkId/deactivate', async (req, res) => {
  try {
    const { linkId } = req.params;

    const result = await pool.query(`
      UPDATE registration_links 
      SET is_active = false, updated_at = NOW() 
      WHERE id = $1 
      RETURNING *
    `, [linkId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Registration link not found' });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Registration link deactivated successfully'
    });
  } catch (error) {
    console.error('Error deactivating registration link:', error);
    res.status(500).json({ success: false, error: 'Failed to deactivate registration link' });
  }
});

// Delete registration link
router.delete('/registration-links/:linkId', async (req, res) => {
  try {
    const { linkId } = req.params;
    
    console.log(`🗑️ Deleting registration link ${linkId}`);

    // First check if link exists
    const checkResult = await pool.query(`
      SELECT * FROM registration_links WHERE id = $1
    `, [linkId]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Registration link not found' });
    }

    const link = checkResult.rows[0];

    // Delete the registration link
    const deleteResult = await pool.query(`
      DELETE FROM registration_links 
      WHERE id = $1 
      RETURNING *
    `, [linkId]);

    console.log('✅ Registration link deleted successfully:', link.description);

    res.json({
      success: true,
      data: deleteResult.rows[0],
      message: 'Registration link deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting registration link:', error);
    res.status(500).json({ success: false, error: 'Failed to delete registration link' });
  }
});

// ============= INSTITUTIONS MANAGEMENT =============

// Get institutions for admin
router.get('/institutions', async (req, res) => {
  try {    // Note: __person doesn't have institution_id, need to get it through __cast -> __production
    // __work doesn't have institution_id, need to get it through __production
    const query = `
      SELECT i.*, 
             COUNT(DISTINCT u.id) as user_count,
             COUNT(DISTINCT p.id) as person_count,
             COUNT(DISTINCT pr.id) as production_count,
             COUNT(DISTINCT w.id) as work_count
      FROM __institution i
      LEFT JOIN __users u ON i.id = u.institution_id
      LEFT JOIN __production pr ON i.id = pr.institution_id
      LEFT JOIN __cast c ON pr.id = c.production_id
      LEFT JOIN __person p ON c.performer_id = p.id
      LEFT JOIN __work w ON pr.work_id = w.id
      GROUP BY i.id, i.name, i.description, i.narrative, i.email
      ORDER BY i.name
    `;
    
    const result = await pool.query(query);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching institutions for admin:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch institutions' });
  }
});

// Get institution statistics
router.get('/institutions/:institutionId/stats', async (req, res) => {
  try {
    const { institutionId } = req.params;    // Note: __person doesn't have institution_id, need to get it through __cast -> __production
    // __work doesn't have institution_id, need to get it through __production
    const statsQuery = `
      SELECT 
        (SELECT COUNT(DISTINCT p.id) 
         FROM __person p 
         JOIN __cast c ON p.id = c.performer_id 
         JOIN __production prod ON c.production_id = prod.id 
         WHERE prod.institution_id = $1) as persons_count,
        (SELECT COUNT(*) FROM __production WHERE institution_id = $1) as productions_count,
        (SELECT COUNT(DISTINCT w.id) 
         FROM __work w 
         JOIN __production prod ON w.id = prod.work_id 
         WHERE prod.institution_id = $1) as works_count,
        (SELECT COUNT(*) FROM __users WHERE institution_id = $1) as users_count,
        (SELECT COUNT(*) FROM __users WHERE institution_id = $1 AND status = 'active') as active_users_count
    `;
    
    const result = await pool.query(statsQuery, [institutionId]);
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching institution stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch institution statistics' });
  }
});

// ============= CONTENT STATISTICS =============

// Get content statistics by institution
router.get('/content/stats-by-institution', async (req, res) => {
  try {
    // Note: __person doesn't have institution_id, need to get it through __cast -> __production
    // __work doesn't have institution_id, need to get it through __production
    const query = `
      SELECT 
        i.id as institution_id,
        i.name as institution_name,
        COUNT(DISTINCT p.id) as persons_count,
        COUNT(DISTINCT pr.id) as productions_count,
        COUNT(DISTINCT w.id) as works_count
      FROM __institution i
      LEFT JOIN __production pr ON i.id = pr.institution_id
      LEFT JOIN __cast c ON pr.id = c.production_id
      LEFT JOIN __person p ON c.performer_id = p.id
      LEFT JOIN __work w ON pr.work_id = w.id
      GROUP BY i.id, i.name
      ORDER BY i.name
    `;
    
    const result = await pool.query(query);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching content stats by institution:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch content statistics' });
  }
});

// Get incomplete content
router.get('/content/incomplete/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const { limit = 50 } = req.query;

    let query;
    let tableName;
    let fields;

    switch (type) {
      case 'persons':
        tableName = '__person';
        fields = 'id, first_name || \' \' || last_name as name, institution_id, created_by';
        break;
      case 'productions':
        tableName = '__production';
        fields = 'id, title as name, institution_id, created_by';
        break;
      case 'works':
        tableName = '__work';
        fields = 'id, title as name, institution_id, created_by';
        break;
      default:
        return res.status(400).json({ success: false, error: 'Invalid content type' });
    }

    query = `
      SELECT ${fields},
             CASE 
               WHEN description IS NULL OR description = '' THEN 0 
               ELSE 1 
             END +
             CASE 
               WHEN image_url IS NULL OR image_url = '' THEN 0 
               ELSE 1 
             END as completion_score
      FROM ${tableName}
      WHERE (description IS NULL OR description = '' OR image_url IS NULL OR image_url = '')
      ORDER BY completion_score ASC
      LIMIT $1
    `;
    
    const result = await pool.query(query, [limit]);
    
    // Calculate completion percentage
    const enrichedData = result.rows.map(item => ({
      ...item,
      completion_percentage: Math.round((item.completion_score / 2) * 100)
    }));
    
    res.json({
      success: true,
      data: enrichedData
    });
  } catch (error) {
    console.error('Error fetching incomplete content:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch incomplete content' });
  }
});

// ============= SYSTEM HEALTH =============

// Verify admin access
router.get('/verify-access', async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Admin access verified',
      user: {
        id: req.user.id,
        email: req.user.email,
        role: req.user.role
      }
    });
  } catch (error) {
    console.error('Error verifying admin access:', error);
    res.status(500).json({ success: false, error: 'Failed to verify access' });
  }
});

// Fix institution assignment for editors
router.post('/fix-editor-institution/:userId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { institution_id } = req.body;
    
    console.log('🔧 Fixing institution for user:', userId);
    console.log('🏛️ Setting institution to:', institution_id);
    
    // Verify user exists and is a editor
    const userCheck = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.institution_id, r.name as role_name
      FROM __users u
      LEFT JOIN __roles r ON u.role = r.id
      WHERE u.id = $1
    `, [userId]);
    
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const user = userCheck.rows[0];
    console.log('👤 User found:', user);
    
    // Verify institution exists
    const instCheck = await pool.query('SELECT id, name FROM __institution WHERE id = $1', [institution_id]);
    if (instCheck.rows.length === 0) {
      return res.status(400).json({ success: false, error: 'Institution not found' });
    }
    
    const institution = instCheck.rows[0];
    console.log('🏛️ Institution found:', institution);
    
    // Update user institution
    const updateResult = await pool.query(`
      UPDATE __users 
      SET institution_id = $1 
      WHERE id = $2 
      RETURNING id, email, first_name, last_name, institution_id
    `, [institution_id, userId]);
    
    if (updateResult.rows.length > 0) {
      console.log('✅ User institution updated successfully');
      res.json({
        success: true,
        data: {
          user: updateResult.rows[0],
          institution: institution
        },
        message: `Institution updated to "${institution.name}"`
      });
    } else {
      res.status(500).json({ success: false, error: 'Failed to update user' });
    }
    
  } catch (error) {
    console.error('❌ Error fixing editor institution:', error);
    res.status(500).json({ success: false, error: 'Failed to fix institution assignment' });
  }
});

// ============= REPORTS =============

// Generate user activity report
router.get('/reports/user-activity', async (req, res) => {
  try {
    const { start_date, end_date, format = 'json' } = req.query;
    
    console.log('📊 Generating user activity report:', { start_date, end_date, format });
    
    if (!start_date || !end_date) {
      return res.status(400).json({ 
        success: false, 
        error: 'Start date and end date are required' 
      });
    }    // Get user activity data
    const activityQuery = `
      SELECT 
        u.email,
        u.first_name,
        u.last_name,
        u.status,
        u.last_access,
        u.role,
        u.institution_id
      FROM __users u
      WHERE u.last_access >= $1::date OR u.last_access IS NOT NULL
      ORDER BY u.last_access DESC NULLS LAST
    `;

    const result = await pool.query(activityQuery, [start_date]);
    
    // Now get roles and institution names for each user separately
    const usersWithDetails = await Promise.all(result.rows.map(async (user) => {
      let role_name = null;
      let institution_name = null;

      // Fetch role name
      if (user.role) {
        try {
          const roleResult = await pool.query(
            'SELECT name FROM __roles WHERE id = $1',
            [user.role]
          );
          if (roleResult.rows.length > 0) {
            role_name = roleResult.rows[0].name;
          }
        } catch (error) {
          console.error('Error fetching role for user:', user.id, error.message);
        }
      }

      // Fetch institution name
      if (user.institution_id) {
        try {
          const instResult = await pool.query(
            'SELECT name FROM __institution WHERE id = $1',
            [user.institution_id]
          );
          if (instResult.rows.length > 0) {
            institution_name = instResult.rows[0].name;
          }
        } catch (error) {          console.error('Error fetching institution for user:', user.email, error.message);
        }
      }

      return { 
        email: user.email,
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        status: user.status,
        last_access: user.last_access,
        role_name: role_name || 'N/A', 
        institution_name: institution_name || 'N/A'
      };
    }));
    
    const reportData = {
      generated_at: new Date().toISOString(),
      period: {
        start_date,
        end_date
      },
      summary: {
        total_users: usersWithDetails.length,
        active_users: usersWithDetails.filter(u => u.last_access && u.last_access >= start_date).length,
        new_users: 0 // Can't determine new users without created_at column
      },
      users: usersWithDetails
    };    if (format === 'csv') {
      // Convert to CSV format
      const csvHeaders = 'Email,First Name,Last Name,Role,Institution,Status,Last Access\\n';
      const csvRows = usersWithDetails.map(user => 
        `"${user.email}","${user.first_name || ''}","${user.last_name || ''}","${user.role_name || ''}","${user.institution_name || ''}","${user.status}","${user.last_access || ''}"`
      ).join('\\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="user-activity-report.csv"');
      return res.send(csvHeaders + csvRows);
    }

    res.json({
      success: true,
      data: reportData
    });
  } catch (error) {
    console.error('Error generating user activity report:', error);
    res.status(500).json({ success: false, error: 'Failed to generate user activity report' });
  }
});

// Generate content report
router.get('/reports/content', async (req, res) => {
  try {
    const { start_date, end_date, institution_id, format = 'json' } = req.query;
    
    console.log('📊 Generating content report:', { start_date, end_date, institution_id, format });
    
    if (!start_date || !end_date) {
      return res.status(400).json({ 
        success: false, 
        error: 'Start date and end date are required' 
      });
    }

    let institutionFilter = '';
    let queryParams = [];
    
    if (institution_id) {
      institutionFilter = ' WHERE i.id = $1';
      queryParams.push(institution_id);
    }    // Get content statistics by institution
    // Note: __person doesn't have institution_id, need to get it through __cast -> __production
    // __work doesn't have institution_id, need to get it through __production
    const contentQuery = `
      SELECT 
        i.name as institution_name,
        it.name as institution_type,
        i.city,
        COUNT(DISTINCT p.id) as persons_count,
        COUNT(DISTINCT pr.id) as productions_count,
        COUNT(DISTINCT w.id) as works_count
      FROM __institution i
      LEFT JOIN __institution_type it ON i.type_id = it.id
      LEFT JOIN __production pr ON i.id = pr.institution_id
      LEFT JOIN __cast c ON pr.id = c.production_id
      LEFT JOIN __person p ON c.performer_id = p.id
      LEFT JOIN __work w ON pr.work_id = w.id
      ${institutionFilter}
      GROUP BY i.id, i.name, it.name, i.city
      ORDER BY i.name
    `;

    const result = await pool.query(contentQuery, queryParams);
    
    const reportData = {
      generated_at: new Date().toISOString(),
      period: {
        start_date,
        end_date
      },
      filters: {
        institution_id: institution_id || null
      },
      summary: {
        total_institutions: result.rows.length,
        total_persons: result.rows.reduce((sum, row) => sum + parseInt(row.persons_count), 0),
        total_productions: result.rows.reduce((sum, row) => sum + parseInt(row.productions_count), 0),
        total_works: result.rows.reduce((sum, row) => sum + parseInt(row.works_count), 0)
      },
      institutions: result.rows
    };

    if (format === 'csv') {
      // Convert to CSV format
      const csvHeaders = 'Institution Name,Type,City,Persons,Productions,Works\\n';
      const csvRows = result.rows.map(inst => 
        `"${inst.institution_name}","${inst.institution_type || ''}","${inst.city || ''}","${inst.persons_count}","${inst.productions_count}","${inst.works_count}"`
      ).join('\\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="content-report.csv"');
      return res.send(csvHeaders + csvRows);
    }

    res.json({
      success: true,
      data: reportData
    });
  } catch (error) {
    console.error('Error generating content report:', error);
    res.status(500).json({ success: false, error: 'Failed to generate content report' });
  }
});

// Generate institution report
router.get('/reports/institutions', async (req, res) => {
  try {
    const { format = 'json' } = req.query;
    
    console.log('📊 Generating institution report, format:', format);    // Get comprehensive institution data
    // Note: __person doesn't have institution_id, need to get it through __cast -> __production
    // __work doesn't have institution_id, need to get it through __production
    const institutionQuery = `
      SELECT 
        i.name,
        it.name as institution_type,
        i.city,
        i.county,
        i.telephone as phone,
        i.email,
        i.website,
        COUNT(DISTINCT p.id) as person_count,
        COUNT(DISTINCT pr.id) as production_count,
        COUNT(DISTINCT w.id) as work_count
      FROM __institution i
      LEFT JOIN __institution_type it ON i.type_id = it.id
      LEFT JOIN __production pr ON i.id = pr.institution_id
      LEFT JOIN __cast c ON pr.id = c.production_id
      LEFT JOIN __person p ON c.performer_id = p.id
      LEFT JOIN __work w ON pr.work_id = w.id
      GROUP BY i.id, i.name, it.name, 
               i.city, i.county, i.telephone, i.email, i.website
      ORDER BY i.name
    `;    const result = await pool.query(institutionQuery);
    
    const reportData = {
      generated_at: new Date().toISOString(),
      summary: {
        total_institutions: result.rows.length,
        total_content: result.rows.reduce((sum, row) => sum + parseInt(row.person_count) + parseInt(row.production_count) + parseInt(row.work_count), 0)
      },
      institutions: result.rows
    };

    if (format === 'csv') {
      // Convert to CSV format
      const csvHeaders = 'Name,Type,City,County,Phone,Email,Website,Persons,Productions,Works\\n';
      const csvRows = result.rows.map(inst => 
        `"${inst.name}","${inst.institution_type || ''}","${inst.city || ''}","${inst.county || ''}","${inst.phone || ''}","${inst.email || ''}","${inst.website || ''}","${inst.person_count}","${inst.production_count}","${inst.work_count}"`
      ).join('\\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="institutions-report.csv"');
      return res.send(csvHeaders + csvRows);
    }

    res.json({
      success: true,
      data: reportData
    });
  } catch (error) {
    console.error('Error generating institutions report:', error);
    res.status(500).json({ success: false, error: 'Failed to generate institutions report' });
  }
});

// Get AI token usage (mock data for now)
router.get('/ai/token-usage', async (req, res) => {
  try {
    console.log('📊 Getting AI token usage for user:', req.user?.email);
    
    // Mock data - in a real app, this would come from AI service logs
    const mockUsage = {
      totalTokens: Math.floor(Math.random() * 50000) + 10000,
      promptTokens: Math.floor(Math.random() * 25000) + 5000,
      completionTokens: Math.floor(Math.random() * 25000) + 5000,
      requestCount: Math.floor(Math.random() * 500) + 100
    };
    
    res.json({
      success: true,
      data: mockUsage
    });
  } catch (error) {
    console.error('❌ Error getting AI token usage:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get AI token usage'
    });
  }
});

// Get AI cost estimate (monthly calculation)
router.get('/ai/cost-estimate', async (req, res) => {
  try {
    console.log('💰 Getting AI cost estimate for user:', req.user?.email);
    
    // Get current month start and end dates
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    
    // Try to get actual usage data from ai_usage table if it exists
    let actualCost = {
      totalCost: 0,
      promptCost: 0,
      completionCost: 0,
      currency: 'USD'
    };
    
    try {
      // Check if ai_usage table exists and get current month usage
      const usageQuery = `
        SELECT 
          SUM(prompt_tokens) as total_prompt_tokens,
          SUM(completion_tokens) as total_completion_tokens,
          COUNT(*) as total_requests
        FROM ai_usage
        WHERE created_at >= $1 AND created_at < $2
      `;
      
      const usageResult = await pool.query(usageQuery, [currentMonthStart, nextMonthStart]);
      
      if (usageResult.rows.length > 0 && usageResult.rows[0].total_requests > 0) {
        const usage = usageResult.rows[0];
        const promptTokens = parseInt(usage.total_prompt_tokens) || 0;
        const completionTokens = parseInt(usage.total_completion_tokens) || 0;
        
        // Azure OpenAI pricing for GPT-4.1-nano (per 1K tokens)
        const promptPricePerK = 0.0001; // $0.10 per 1M tokens = $0.0001 per 1K tokens
        const completionPricePerK = 0.0004; // $0.40 per 1M tokens = $0.0004 per 1K tokens
        
        actualCost.promptCost = (promptTokens / 1000) * promptPricePerK;
        actualCost.completionCost = (completionTokens / 1000) * completionPricePerK;
        actualCost.totalCost = actualCost.promptCost + actualCost.completionCost;
        
        console.log('📊 Calculated costs from actual usage:', {
          promptTokens,
          completionTokens,
          promptCost: actualCost.promptCost,
          completionCost: actualCost.completionCost,
          totalCost: actualCost.totalCost
        });
      } else {
        console.log('ℹ️ No AI usage data found for current month, using zero costs');
      }
    } catch (tableError) {
      console.log('ℹ️ AI usage table not found, using zero costs:', tableError.message);
    }
    
    // Format costs to 2 decimal places
    actualCost.totalCost = actualCost.totalCost.toFixed(4);
    actualCost.promptCost = actualCost.promptCost.toFixed(4);
    actualCost.completionCost = actualCost.completionCost.toFixed(4);
    
    res.json({
      success: true,
      data: {
        ...actualCost,
        monthStart: currentMonthStart.toISOString(),
        monthEnd: nextMonthStart.toISOString(),
        isCurrentMonth: true
      }
    });
  } catch (error) {
    console.error('❌ Error getting AI cost estimate:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get AI cost estimate'
    });
  }
});

// Get AI daily usage (mock data for now)
router.get('/ai/daily-usage', async (req, res) => {
  try {
    console.log('📈 Getting AI daily usage for user:', req.user?.email);
    
    // Mock daily usage data for the last 30 days
    const mockDailyUsage = [];
    const today = new Date();
    
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      mockDailyUsage.push({
        date: date.toISOString().split('T')[0],
        tokens: Math.floor(Math.random() * 2000) + 500,
        requests: Math.floor(Math.random() * 50) + 10,
        cost: (Math.random() * 5 + 1).toFixed(2)
      });
    }
    
    res.json({
      success: true,
      data: mockDailyUsage
    });
  } catch (error) {
    console.error('❌ Error getting AI daily usage:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get AI daily usage'
    });
  }
});

// ============= ABOUT US CONTENT MANAGEMENT =============

// Get about us content
router.get('/about-content', async (req, res) => {
  try {
    console.log('📄 Getting about us content');
    
    // Create table if it doesn't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS about_content (
        id SERIAL PRIMARY KEY,
        content TEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW(),
        updated_by UUID REFERENCES directus_users(id)
      )
    `);    const result = await pool.query(`
      SELECT ac.content, ac.updated_at, 
             u.first_name || ' ' || u.last_name as updated_by_name
      FROM about_content ac
      LEFT JOIN __users u ON ac.updated_by = u.id
      ORDER BY ac.updated_at DESC
      LIMIT 1
    `);
    
    if (result.rows.length === 0) {
      return res.json({
        success: true,
        content: null
      });
    }
      res.json({
      success: true,
      content: result.rows[0].content,
      lastUpdated: result.rows[0].updated_at,
      updatedBy: result.rows[0].updated_by_name
    });
  } catch (error) {
    console.error('❌ Error fetching about content:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch about content'
    });
  }
});

// Update about us content
router.put('/about-content', async (req, res) => {
  try {
    const { content } = req.body;
    
    console.log('📄 Updating about us content by user:', req.user?.email);
    console.log('📄 Request user object:', req.user);
    console.log('📄 Content length:', content?.length);
    
    if (!content || content.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Content is required'
      });    }
    
    // Create table if it doesn't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS about_content (
        id SERIAL PRIMARY KEY,
        content TEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW(),
        updated_by INTEGER REFERENCES __users(id)
      )
    `);
    
    // Check if content exists, update or insert
    const existingResult = await pool.query('SELECT id FROM about_content LIMIT 1');
    
    let result;
    if (existingResult.rows.length > 0) {
      // Update existing content
      result = await pool.query(`
        UPDATE about_content 
        SET content = $1, updated_at = NOW(), updated_by = $2
        WHERE id = $3
        RETURNING *
      `, [content.trim(), req.user.id, existingResult.rows[0].id]);
    } else {
      // Insert new content
      result = await pool.query(`
        INSERT INTO about_content (content, updated_by)
        VALUES ($1, $2)
        RETURNING *
      `, [content.trim(), req.user.id]);
    }
    
    console.log('✅ About content updated successfully');
    
    res.json({
      success: true,
      data: result.rows[0],
      message: 'About content updated successfully'
    });  } catch (error) {
    console.error('❌ Error updating about content:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update about content'
    });
  }
});

// ============= EDITABLE CONTENT MANAGEMENT =============

// Generic content update endpoint for EditableTextSection and EditableDropdownSection
router.put('/:type/:entityId/content', async (req, res) => {
  try {
    const { type, entityId } = req.params;
    const { field, content } = req.body;
    
    console.log(`📝 Updating content for ${type} ${entityId}, field: ${field}, content length: ${content?.length || 0}`);
    
    // Validate inputs
    if (!type || !entityId || !field) {
      return res.status(400).json({
        success: false,
        error: 'Type, entity ID, and field are required'
      });
    }

    // Map type to table name
    let tableName;
    switch (type) {
      case 'production':
        tableName = '__production';
        break;
      case 'person':
        tableName = '__person';
        break;
      case 'work':
        tableName = '__work';
        break;
      case 'institution':
        tableName = '__institution';
        break;
      default:
        return res.status(400).json({
          success: false,
          error: `Unsupported entity type: ${type}`
        });
    }    // Check if entity exists
    const checkQuery = `SELECT id FROM ${tableName} WHERE id = $1`;
    const checkResult = await pool.query(checkQuery, [entityId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: `${type} with ID ${entityId} not found`
      });
    }    // VALIDATION: Check if the field exists in the table (case-insensitive)
    const columnCheckQuery = `
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = $1 
      AND LOWER(column_name) = LOWER($2)
    `;
    const columnCheckResult = await pool.query(columnCheckQuery, [tableName, field]);
    
    if (columnCheckResult.rows.length === 0) {
      console.error(`❌ Column '${field}' does not exist in table '${tableName}'`);
      
      // Try to add the column automatically (for TEXT fields only)
      try {
        console.log(`🔧 Attempting to add column '${field}' to table '${tableName}'...`);
        const alterQuery = `ALTER TABLE ${tableName} ADD COLUMN "${field}" TEXT`;
        await pool.query(alterQuery);
        console.log(`✅ Successfully added column '${field}' to table '${tableName}'`);
      } catch (alterError) {
        console.error(`❌ Failed to add column '${field}':`, alterError);
        console.error(`❌ Error details:`, alterError.message);
        return res.status(400).json({
          success: false,
          error: `Field '${field}' does not exist in ${type} table and could not be created automatically. Error: ${alterError.message}`
        });
      }
    }
      // Update the specific field
    // 🔧 FIX: Sync title_ro to title (and name_ro to name) for backward compatibility
    let updateQuery;
    const syncFields = {
      'title_ro': 'title',
      'name_ro': 'name'
    };
    
    if (syncFields[field]) {
      // Sync both fields for compatibility
      const mainField = syncFields[field];
      updateQuery = `UPDATE ${tableName} SET "${field}" = $1, "${mainField}" = $1, updated_at = NOW() WHERE id = $2 RETURNING *`;
      console.log(`🔄 Syncing ${field} to ${mainField} for backward compatibility`);
    } else {
      updateQuery = `UPDATE ${tableName} SET "${field}" = $1, updated_at = NOW() WHERE id = $2 RETURNING *`;
    }
    
    const updateResult = await pool.query(updateQuery, [content || '', entityId]);
    
    if (updateResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: `Failed to update ${type}`
      });
    }
    
    console.log(`✅ Successfully updated ${field} for ${type} ${entityId}`);
    
    res.json({
      success: true,
      data: updateResult.rows[0],
      message: `${field} updated successfully`
    });

  } catch (error) {
    console.error(`❌ Error updating ${req.params.type} content:`, error);
    
    // Handle specific PostgreSQL errors
    if (error.code === '42703') {
      return res.status(400).json({
        success: false,
        error: `Field '${req.body.field}' does not exist in ${req.params.type} table`
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Failed to update content'
    });
  }
});

// ============= FORM FIELDS MANAGEMENT =============

// Get form fields for an entity
router.get('/form-fields/:entityType', async (req, res) => {
  try {
    const { entityType } = req.params;
    const { management } = req.query;
    
    console.log(`📋 Getting form fields for ${entityType} (management: ${management})`);
      // Tables are created by middleware, just log what we're doing
    console.log('🔍 Form fields tables should already exist from middleware...');
      // Skip auto-creation of default fields - let admin manually add fields if needed
    // This prevents unwanted recreation of fields after they've been deleted
    console.log(`📋 Retrieving existing form fields for ${entityType}...`);
    
    let query = `
      SELECT 
        id,
        field_id,
        entity_type,
        label,
        field_type,
        required,
        editable,
        custom,
        options,
        display_order,
        is_active,
        created_at,
        updated_at
      FROM form_fields 
      WHERE entity_type = $1
    `;
    
    // If not in management mode, only return active fields
    if (!management) {
      query += ' AND is_active = true';
    }
    
    query += ' ORDER BY display_order ASC, label ASC';
    
    const result = await pool.query(query, [entityType]);
    
    console.log(`✅ Found ${result.rows.length} form fields for ${entityType}`);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting form fields:', error);
    console.error('❌ Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      stack: error.stack
    });
    res.status(500).json({
      success: false,
      error: 'Failed to get form fields',
      details: error.message
    });
  }
});

// Create new form field
router.post('/form-fields', async (req, res) => {
  try {    const { 
      entity_type, 
      field_id, 
      display_name, 
      field_type, 
      is_required, 
      field_options 
    } = req.body;
    
    console.log('📋 Creating new form field:', req.body);
    
    if (!entity_type || !field_id || !display_name) {
      return res.status(400).json({
        success: false,
        error: 'Entity type, field ID, and display name are required'
      });
    }
    
    // Check if field already exists
    const existingField = await pool.query(
      'SELECT id FROM form_fields WHERE entity_type = $1 AND field_id = $2',
      [entity_type, field_id]
    );
    
    if (existingField.rows.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'Field with this ID already exists for this entity'
      });
    }
    
    // Get next display order
    const orderResult = await pool.query(
      'SELECT COALESCE(MAX(display_order), 0) + 1 as next_order FROM form_fields WHERE entity_type = $1',
      [entity_type]
    );
    const nextOrder = orderResult.rows[0].next_order;
    
    const result = await pool.query(`
      INSERT INTO form_fields (
        entity_type, field_id, label, field_type, required, 
        editable, custom, options, display_order, is_active
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `, [
      entity_type,
      field_id,
      display_name,
      field_type || 'text',
      is_required || false,
      true, // editable
      true, // custom (user-created fields are custom)
      field_options || null,
      nextOrder,
      true // is_active
    ]);
    
    console.log('✅ Form field created successfully:', result.rows[0]);
    
    res.json({
      success: true,
      data: result.rows[0],
      message: 'Form field created successfully'
    });
    
  } catch (error) {
    console.error('❌ Error creating form field:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create form field'
    });
  }
});

// Update form field (including field_id editing)
router.put('/form-fields/:fieldId', async (req, res) => {
  try {
    const { fieldId } = req.params;
    const updates = req.body;
    
    console.log(`📋 Updating form field ${fieldId}:`, updates);
    
    // Get current field data
    const currentField = await pool.query(
      'SELECT * FROM form_fields WHERE id = $1',
      [fieldId]
    );
    
    if (currentField.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Form field not found'
      });
    }
    
    const field = currentField.rows[0];
      // Check if field_id is being updated
    if (updates.field_id && updates.field_id !== field.field_id) {
      // Validate that the new field_id doesn't already exist for this entity
      const existingField = await pool.query(
        'SELECT id FROM form_fields WHERE entity_type = $1 AND field_id = $2 AND id != $3',
        [field.entity_type, updates.field_id, fieldId]
      );
      
      if (existingField.rows.length > 0) {
        return res.status(409).json({
          success: false,
          error: 'Field with this ID already exists for this entity'
        });
      }
      
      console.log(`🔄 Allowing field_id change from ${field.field_id} to ${updates.field_id} (system fields now editable)`);
    }
    
    // Build update query dynamically based on provided fields
    const updateFields = [];
    const values = [];
    let paramIndex = 1;
    
    if (updates.field_id !== undefined) {
      updateFields.push(`field_id = $${paramIndex}`);
      values.push(updates.field_id);
      paramIndex++;
    }
    
    if (updates.label !== undefined) {
      updateFields.push(`label = $${paramIndex}`);
      values.push(updates.label);
      paramIndex++;
    }
    
    if (updates.field_type !== undefined) {
      updateFields.push(`field_type = $${paramIndex}`);
      values.push(updates.field_type);
      paramIndex++;
    }
    
    if (updates.required !== undefined) {
      updateFields.push(`required = $${paramIndex}`);
      values.push(updates.required);
      paramIndex++;
    }
    
    if (updates.is_active !== undefined) {
      updateFields.push(`is_active = $${paramIndex}`);
      values.push(updates.is_active);
      paramIndex++;
    }
    
    if (updates.options !== undefined) {
      updateFields.push(`options = $${paramIndex}`);
      values.push(updates.options);
      paramIndex++;
    }
    
    if (updates.display_order !== undefined) {
      updateFields.push(`display_order = $${paramIndex}`);
      values.push(updates.display_order);
      paramIndex++;
    }
    
    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No valid fields to update'
      });
    }
    
    // Add updated_at timestamp
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    
    // Add field ID to values for WHERE clause
    values.push(fieldId);
    
    const updateQuery = `
      UPDATE form_fields 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    
    const result = await pool.query(updateQuery, values);
    
    console.log('✅ Form field updated successfully:', result.rows[0]);
    
    res.json({
      success: true,
      data: result.rows[0],
      message: 'Form field updated successfully'
    });
    
  } catch (error) {
    console.error('❌ Error updating form field:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update form field'
    });
  }
});

// Delete form field (only custom fields)
router.delete('/form-fields/:fieldId', async (req, res) => {
  try {
    const { fieldId } = req.params;
    
    console.log(`📋 Deleting form field ${fieldId}`);
    
    // Get field info first
    const fieldResult = await pool.query(
      'SELECT * FROM form_fields WHERE id = $1',
      [fieldId]
    );
    
    if (fieldResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Form field not found'
      });
    }
    
    const field = fieldResult.rows[0];
    
    // Only allow deletion of custom fields
    if (!field.custom) {
      return res.status(403).json({
        success: false,
        error: 'Cannot delete system fields'
      });
    }
    
    // Delete the field
    const deleteResult = await pool.query(
      'DELETE FROM form_fields WHERE id = $1 RETURNING *',
      [fieldId]
    );
    
    // Also delete any associated field values
    try {
      await pool.query(
        'DELETE FROM form_field_values WHERE field_id = $1',
        [field.field_id]
      );
    } catch (error) {
      console.warn('Warning: Could not delete field values (table may not exist):', error.message);
    }
    
    console.log('✅ Form field deleted successfully:', deleteResult.rows[0]);
    
    res.json({
      success: true,
      data: deleteResult.rows[0],
      message: 'Form field deleted successfully'
    });
    
  } catch (error) {
    console.error('❌ Error deleting form field:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete form field'
    });
  }
});

// ============= VOCABULARY MANAGEMENT =============

// Get all vocabulary requests
router.get('/vocabulary-requests', async (req, res) => {
  try {
    const { status = 'all', page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];

    if (status !== 'all') {
      whereClause = 'WHERE vr.status = $1';
      params.push(status);
    }

    const query = `
      SELECT 
        vr.*,
        du_requester.first_name || ' ' || du_requester.last_name as requester_name,
        du_requester.email as requester_email,
        du_reviewer.first_name || ' ' || du_reviewer.last_name as reviewer_name,
        i.name as requester_institution
      FROM vocabulary_requests vr
      LEFT JOIN __users du_requester ON vr.requested_by = du_requester.id
      LEFT JOIN __users du_reviewer ON vr.reviewed_by = du_reviewer.id
      LEFT JOIN __institution i ON du_requester.institution_id = i.id
      ${whereClause}
      ORDER BY vr.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    params.push(limit, offset);
    const result = await pool.query(query, params);

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM vocabulary_requests vr ${whereClause}`;
    const countParams = status !== 'all' ? [status] : [];
    const countResult = await pool.query(countQuery, countParams);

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
    console.error('Error fetching vocabulary requests:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch vocabulary requests' });
  }
});

// Approve vocabulary request
router.post('/vocabulary-requests/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const { review_notes } = req.body;
    const adminId = req.user.id;

    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Get the request details
      const requestResult = await client.query(`
        SELECT * FROM vocabulary_requests WHERE id = $1
      `, [id]);

      if (requestResult.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Request not found' });
      }

      const request = requestResult.rows[0];

      // Update request status
      await client.query(`
        UPDATE vocabulary_requests 
        SET status = 'approved', reviewed_by = $1, review_notes = $2, approved_at = NOW()
        WHERE id = $3
      `, [adminId, review_notes, id]);

      // Add the new vocabulary item
      const categoryResult = await client.query(`
        SELECT id FROM vocabulary_categories 
        WHERE category_name = $1 AND entity_type = $2
      `, [`${request.entity_type}_${request.request_type}s`, request.entity_type]);

      if (categoryResult.rows.length > 0) {
        await client.query(`
          INSERT INTO vocabulary_items (category_id, value, display_name, description, created_by)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (category_id, value) DO NOTHING
        `, [
          categoryResult.rows[0].id,
          request.requested_value.toLowerCase(),
          request.requested_value,
          request.description,
          adminId
        ]);
      }

      // Update notification
      await client.query(`
        UPDATE admin_notifications 
        SET status = 'read', read_at = NOW()
        WHERE related_entity_type = 'vocabulary_request' AND related_entity_id = $1
      `, [id]);

      await client.query('COMMIT');

      res.json({ success: true, message: 'Vocabulary request approved successfully' });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }  } catch (error) {
    console.error('Error approving vocabulary request:', error);
    res.status(500).json({ success: false, error: 'Failed to approve vocabulary request' });
  }
});

// Reject vocabulary request
router.post('/vocabulary-requests/:id/reject', async (req, res) => {
  try {
    const { id } = req.params;
    const { review_notes } = req.body;
    const adminId = req.user.id;

    await pool.query(`
      UPDATE vocabulary_requests 
      SET status = 'rejected', reviewed_by = $1, review_notes = $2
      WHERE id = $3
    `, [adminId, review_notes, id]);

    // Update notification
    await pool.query(`
      UPDATE admin_notifications 
      SET status = 'read', read_at = NOW()
      WHERE related_entity_type = 'vocabulary_request' AND related_entity_id = $1
    `, [id]);

    res.json({ success: true, message: 'Vocabulary request rejected' });
  } catch (error) {
    console.error('Error rejecting vocabulary request:', error);
    res.status(500).json({ success: false, error: 'Failed to reject vocabulary request' });
  }
});

// ============= VOCABULARY ITEMS MANAGEMENT =============

// Get all vocabulary items for management
router.get('/vocabulary-items', async (req, res) => {
  try {
    const { category, search, page = 1, limit = 20 } = req.query; // Default to 20 items per page
    const offset = (parseInt(page) - 1) * parseInt(limit);

    console.log('🔍 Fetching vocabulary items with filters:', { category, search, page, limit });

    // Start with vocabulary_requests table (the main source)
    let vocabularyData = [];
    
    try {
      console.log('📊 Fetching from vocabulary_requests table...');
      
      // Get items from vocabulary_requests table (approved ones)
      const vocabRequestsQuery = `
        SELECT vr.*, 
               COALESCE(du_requester.first_name || ' ' || du_requester.last_name, 'System') as requester_name,
               COALESCE(du_requester.email, 'system@domain.com') as requester_email
        FROM vocabulary_requests vr
        LEFT JOIN __users du_requester ON vr.requested_by = du_requester.id
        WHERE vr.status = 'approved'
        ORDER BY vr.created_at DESC
      `;
      const vocabRequestsResult = await pool.query(vocabRequestsQuery);
      
      console.log(`📊 Found ${vocabRequestsResult.rows.length} approved vocabulary requests`);
      
      vocabRequestsResult.rows.forEach(row => {
        vocabularyData.push({
          id: row.id,
          category: row.category,
          value: row.value || row.requested_value || '',
          requested_value: row.requested_value || row.value || '',
          display_name: row.display_name || row.requested_value || row.value || '',
          description: row.description || '',
          status: row.status,
          created_at: row.created_at,
          source: 'vocabulary_requests',
          requester_name: row.requester_name,
          requester_email: row.requester_email,
          editable: true // Items from vocabulary_requests can be edited/deleted
        });
      });

    } catch (dbError) {
      console.error('❌ Error fetching from vocabulary_requests:', dbError.message);
      // Continue with empty data rather than failing
    }

    // Add a few key vocabulary items from other tables (read-only)
    try {
      console.log('📊 Fetching additional vocabulary from other tables...');
        // Helper function to safely add items from other tables
      const addVocabularyItems = (items, sourceCategory, source, tableName) => {
        items.forEach((item, index) => {
          const value = item.value || item.name || item.genre || item.language || item.qualifier || '';
          if (value && value.trim()) {
            vocabularyData.push({
              id: `${source}_${index}_${Date.now()}`, // Unique ID for display purposes
              category: sourceCategory,
              value: value,
              requested_value: value,
              display_name: value,
              description: `Existent în sistem (${tableName})`,
              status: 'approved',
              created_at: new Date().toISOString(),
              source: source,
              requester_name: 'System',
              requester_email: 'system@domain.com',
              editable: true // Allow admins to edit all vocabulary items
            });
          }
        });
      };// Get ALL vocabulary from different tables
        // 1. Work categories from __work_category table
      try {
        const workCategoriesResult = await pool.query(`
          SELECT DISTINCT wc.name as value 
          FROM __work_category wc
          INNER JOIN __work w ON w.category_id = wc.id
          WHERE wc.name IS NOT NULL AND wc.name != '' AND LENGTH(TRIM(wc.name)) > 1
        `);
        
        // Add hardcoded work categories from forms
        const hardcodedWorkCategories = [
          { value: 'Teatru' }, { value: 'Roman' }, { value: 'Poezie' }, 
          { value: 'Dramă' }, { value: 'Nuvelă' }, { value: 'Eseu' }, 
          { value: 'Proză' }, { value: 'Operă' }, { value: 'Operetă' }, 
          { value: 'Musical' }, { value: 'Balet' }
        ];
        
        // Combine DB categories with hardcoded ones
        const allWorkCategories = [...workCategoriesResult.rows, ...hardcodedWorkCategories];
        addVocabularyItems(allWorkCategories, 'work_category', '__work_category', 'Categorii lucrări');
      } catch (err) {
        console.log('⚠️ Could not fetch work categories:', err.message);
      }      // 2. Work genres
      try {
        const workGenresResult = await pool.query(`
          SELECT DISTINCT genre as value FROM __work 
          WHERE genre IS NOT NULL AND genre != '' AND LENGTH(TRIM(genre)) > 1
        `);
        
        // Add hardcoded work genres from forms
        const hardcodedWorkGenres = [
          { value: 'drama' }, { value: 'comedie' }, { value: 'tragedie' }, 
          { value: 'roman' }, { value: 'nuvela' }, { value: 'poezie' }
        ];
        
        // Combine DB genres with hardcoded ones
        const allWorkGenres = [...workGenresResult.rows, ...hardcodedWorkGenres];
        addVocabularyItems(allWorkGenres, 'work_genre', '__work', 'Lucrări');
      } catch (err) {
        console.log('⚠️ Could not fetch work genres:', err.message);
      }      // 3. Work languages  
      try {
        const workLanguagesResult = await pool.query(`
          SELECT DISTINCT language as value FROM __work 
          WHERE language IS NOT NULL AND language != '' AND LENGTH(TRIM(language)) > 1
          UNION
          SELECT DISTINCT original_language as value FROM __work 
          WHERE original_language IS NOT NULL AND original_language != '' AND LENGTH(TRIM(original_language)) > 1
        `);
        
        // Add hardcoded work languages from forms
        const hardcodedWorkLanguages = [
          { value: 'romana' }, { value: 'engleza' }, { value: 'franceza' }, 
          { value: 'germana' }, { value: 'italiana' }, { value: 'spaniola' }, 
          { value: 'rusa' }
        ];
        
        // Combine DB languages with hardcoded ones
        const allWorkLanguages = [...workLanguagesResult.rows, ...hardcodedWorkLanguages];
        addVocabularyItems(allWorkLanguages, 'work_language', '__work', 'Limbi lucrări');
      } catch (err) {
        console.log('⚠️ Could not fetch work languages:', err.message);
      }// 4. Production genres
      try {
        const prodGenresResult = await pool.query(`
          SELECT DISTINCT genre as value FROM __production 
          WHERE genre IS NOT NULL AND genre != '' AND LENGTH(TRIM(genre)) > 1
        `);
        
        // Add hardcoded production genres from forms
        const hardcodedProductionGenres = [
          { value: 'drama' }, { value: 'comedie' }, { value: 'tragedie' }, 
          { value: 'musical' }, { value: 'opera' }, { value: 'balet' }, 
          { value: 'opereta' }, { value: 'dans' }, { value: 'concert' }, 
          { value: 'recital' }, { value: 'spectacol_coregrafic' }, 
          { value: 'teatru_pentru_copii' }, { value: 'altele' }
        ];
        
        // Combine DB genres with hardcoded ones
        const allProductionGenres = [...prodGenresResult.rows, ...hardcodedProductionGenres];
        addVocabularyItems(allProductionGenres, 'production_genre', '__production', 'Spectacole');
      } catch (err) {
        console.log('⚠️ Could not fetch production genres:', err.message);
      }      // 5. Production types
      try {
        const prodTypesResult = await pool.query(`
          SELECT DISTINCT production_type as value FROM __production 
          WHERE production_type IS NOT NULL AND production_type != '' AND LENGTH(TRIM(production_type)) > 1
        `);
        
        // Add hardcoded production types from forms
        const hardcodedProductionTypes = [
          { value: 'teatru' }, { value: 'opera' }, { value: 'balet' }, 
          { value: 'opereta' }, { value: 'musical' }, { value: 'dans' }, 
          { value: 'concert' }, { value: 'film' }, { value: 'altele' }
        ];
        
        // Combine DB types with hardcoded ones
        const allProductionTypes = [...prodTypesResult.rows, ...hardcodedProductionTypes];
        addVocabularyItems(allProductionTypes, 'production_production_type', '__production', 'Tipuri spectacole');
      } catch (err) {
        console.log('⚠️ Could not fetch production types:', err.message);
      }      // 6. Production languages
      try {
        const prodLanguagesResult = await pool.query(`
          SELECT DISTINCT language as value FROM __production 
          WHERE language IS NOT NULL AND language != '' AND LENGTH(TRIM(language)) > 1
        `);
        
        // Add hardcoded production languages from forms
        const hardcodedProductionLanguages = [
          { value: 'romana' }, { value: 'engleza' }, { value: 'franceza' }, 
          { value: 'germana' }, { value: 'italiana' }, { value: 'spaniola' }, 
          { value: 'rusa' }, { value: 'maghiara' }, { value: 'bulgara' }, 
          { value: 'sarba' }, { value: 'ucraineana' }, { value: 'altele' }
        ];
        
        // Combine DB languages with hardcoded ones
        const allProductionLanguages = [...prodLanguagesResult.rows, ...hardcodedProductionLanguages];
        addVocabularyItems(allProductionLanguages, 'production_language', '__production', 'Limbi spectacole');
      } catch (err) {
        console.log('⚠️ Could not fetch production languages:', err.message);
      }      // 7. Person professions from qualifier field
      try {
        const professionsResult = await pool.query(`
          SELECT DISTINCT qualifier as value FROM __person 
          WHERE qualifier IS NOT NULL AND qualifier != '' AND qualifier != 'Unknown' 
          AND LENGTH(TRIM(qualifier)) > 2
        `);
        
        // Add hardcoded person professions from forms
        const hardcodedPersonProfessions = [
          { value: 'Actor' }, { value: 'Actriță' }, { value: 'Regizor' }, 
          { value: 'Dramaturg' }, { value: 'Scenograf' }, { value: 'Coregraf' }, 
          { value: 'Compozitor' }, { value: 'Director artistic' }, 
          { value: 'Director executiv' }, { value: 'Critic teatral' }, 
          { value: 'Profesor' }, { value: 'Traducător' }, { value: 'Producător' }, 
          { value: 'Scenograf lumini' }, { value: 'Scenograf sunet' }, { value: 'Altele' }
        ];
        
        // Combine DB professions with hardcoded ones
        const allPersonProfessions = [...professionsResult.rows, ...hardcodedPersonProfessions];
        addVocabularyItems(allPersonProfessions, 'person_profession', '__person', 'Profesii persoane');
      } catch (err) {
        console.log('⚠️ Could not fetch person professions:', err.message);
      }      // 8. Person qualifications (filtered from qualifier field for qualification-like values)
      try {
        const qualificationsResult = await pool.query(`
          SELECT DISTINCT qualifier as value FROM __person 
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
        `);
        
        // Add hardcoded person qualifications from forms
        const hardcodedPersonQualifications = [
          { value: 'Actor principal' }, { value: 'Actor secundar' }, 
          { value: 'Regizor principal' }, { value: 'Regizor asistent' },
          { value: 'Dramaturg' }, { value: 'Scenograf' }, { value: 'Coregraf' }, 
          { value: 'Compozitor' }, { value: 'Director artistic' },
          { value: 'Director executiv' }, { value: 'Critic teatral' }, 
          { value: 'Profesor' }, { value: 'Traducător' }, { value: 'Producător' }, 
          { value: 'Scenograf lumini' }, { value: 'Scenograf sunet' }, { value: 'Altele' }
        ];
        
        // Combine DB qualifications with hardcoded ones
        const allPersonQualifications = [...qualificationsResult.rows, ...hardcodedPersonQualifications];
        addVocabularyItems(allPersonQualifications, 'person_qualification', '__person', 'Calificări persoane');
      } catch (err) {
        console.log('⚠️ Could not fetch person qualifications:', err.message);
      }

      // 9. Countries from __country table
      try {
        const countriesResult = await pool.query(`
          SELECT DISTINCT c.name as value 
          FROM __country c
          WHERE c.name IS NOT NULL AND c.name != '' AND LENGTH(TRIM(c.name)) > 1
          UNION
          SELECT DISTINCT nationality as value
          FROM __person 
          WHERE nationality IS NOT NULL 
            AND nationality != '' 
            AND nationality != 'Unknown'
            AND LENGTH(TRIM(nationality)) > 1
        `);
        addVocabularyItems(countriesResult.rows, 'person_country', '__country', 'Țări/Naționalități');
      } catch (err) {
        console.log('⚠️ Could not fetch countries:', err.message);
      }

      // 10. Institution types
      try {
        const institutionTypesResult = await pool.query(`
          SELECT DISTINCT type as value FROM __institution 
          WHERE type IS NOT NULL AND type != '' AND LENGTH(TRIM(type)) > 1
        `);
        addVocabularyItems(institutionTypesResult.rows, 'institution_type', '__institution', 'Tipuri instituții');
      } catch (err) {
        console.log('⚠️ Could not fetch institution types:', err.message);
      }

      // 11. Cities from institutions
      try {
        const citiesResult = await pool.query(`
          SELECT DISTINCT city as value FROM __institution 
          WHERE city IS NOT NULL AND city != '' AND LENGTH(TRIM(city)) > 1
        `);
        addVocabularyItems(citiesResult.rows, 'location_city', '__institution', 'Orașe');
      } catch (err) {
        console.log('⚠️ Could not fetch cities:', err.message);
      }

    } catch (dbError) {
      console.log('⚠️ Could not fetch additional vocabulary, continuing with vocabulary_requests only:', dbError.message);
    }    // Remove duplicates and filter by category and search
    const uniqueItems = [];
    const seenValues = new Set();
    
    vocabularyData.forEach(item => {
      // For items from vocabulary_requests, use the actual ID, for others use the generated key
      const key = item.source === 'vocabulary_requests' ? 
        `vocab_req_${item.id}` : 
        `${item.category}_${item.requested_value.toLowerCase()}`;
        
      if (!seenValues.has(key)) {
        seenValues.add(key);
        
        // Apply category filter
        if (category && category !== 'all' && item.category !== category) {
          return;
        }
        
        // Apply search filter
        if (search && search.trim()) {
          const searchTerm = search.trim().toLowerCase();
          const itemValue = (item.requested_value || '').toLowerCase();
          if (!itemValue.includes(searchTerm)) {
            return;
          }
        }
        
        uniqueItems.push(item);
      }
    });

    // Sort by category then by value
    uniqueItems.sort((a, b) => {
      if (a.category !== b.category) {
        return a.category.localeCompare(b.category);
      }
      return (a.requested_value || '').localeCompare(b.requested_value || '');
    });

    // Apply pagination
    const total = uniqueItems.length;
    const paginatedItems = uniqueItems.slice(offset, offset + parseInt(limit));

    console.log(`✅ Found ${total} vocabulary items, returning ${paginatedItems.length} for page ${page}`);
    
    // Add some debug info about the data
    const categoryBreakdown = {};
    uniqueItems.forEach(item => {
      categoryBreakdown[item.category] = (categoryBreakdown[item.category] || 0) + 1;
    });
    console.log('📊 Category breakdown:', categoryBreakdown);

    res.json({
      success: true,
      data: paginatedItems,
      pagination: {
        total: total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      },
      debug: {
        categoriesFound: Object.keys(categoryBreakdown),
        totalItems: total,
        sources: [...new Set(uniqueItems.map(item => item.source))]
      }
    });
  } catch (error) {
    console.error('❌ Error fetching vocabulary items:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch vocabulary items',
      details: error.message 
    });
  }
});

// Update vocabulary item
router.put('/vocabulary-items/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { requested_value, description } = req.body;
    const adminId = req.user.id;

    console.log('🔧 PUT vocabulary-items called with ID:', id);
    console.log('🔧 Request body:', { requested_value, description });

    if (!requested_value || !requested_value.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Termenul este obligatoriu'
      });
    }

    // Check if the ID is from vocabulary_requests (direct update) or from other sources (create new entry)
    if (id.includes('__') || id.includes('_')) {
      // This is a generated ID from other tables or hardcoded values
      console.log('🔧 Processing generated ID:', id);
      
      // Parse the ID to extract category information
      // Handle IDs like "__institution_16_1755729706778" or "production_genre_1_timestamp"
      const parts = id.startsWith('__') ? id.substring(2).split('_') : id.split('_');
      console.log('🔍 ID parts:', parts);
      
      let category = 'unknown';
      let entityType = 'unknown';
      let requestType = 'unknown';
      
      if (parts.length >= 1) {
        const firstPart = parts[0];
        const secondPart = parts[1];
        
        // Handle different ID patterns
        if (firstPart === 'production' && secondPart === 'genre') {
          category = 'production_genre';
          entityType = 'production';
          requestType = 'genre';
        } else if (firstPart === 'production' && secondPart === 'production') {
          category = 'production_production_type';
          entityType = 'production';
          requestType = 'type';
        } else if (firstPart === 'production' && secondPart === 'language') {
          category = 'production_language';
          entityType = 'production';
          requestType = 'language';
        } else if (firstPart === 'work' && secondPart === 'category') {
          category = 'work_category';
          entityType = 'work';
          requestType = 'category';
        } else if (firstPart === 'work' && secondPart === 'genre') {
          category = 'work_genre';
          entityType = 'work';
          requestType = 'genre';
        } else if (firstPart === 'work' && secondPart === 'language') {
          category = 'work_language';
          entityType = 'work';
          requestType = 'language';
        } else if (firstPart === 'person' && secondPart === 'profession') {
          category = 'person_profession';
          entityType = 'person';
          requestType = 'profession';
        } else if (firstPart === 'person' && secondPart === 'qualification') {
          category = 'person_qualification';
          entityType = 'person';
          requestType = 'qualification';
        } else if (firstPart === 'person' && secondPart === 'country') {
          category = 'person_country';
          entityType = 'person';
          requestType = 'country';
        } else if (firstPart === 'institution' && secondPart === 'type') {
          category = 'institution_type';
          entityType = 'institution';
          requestType = 'type';
        } else if (firstPart === 'location' && secondPart === 'city') {
          category = 'location_city';
          entityType = 'location';
          requestType = 'city';
        } else {
          // Single word categories (like "institution" from "__institution_16_1755729706778")
          category = `institution_type`;  // Default institution entries to institution_type
          entityType = 'institution';
          requestType = 'type';
        }
      }
      
      console.log('📊 Parsed category info:', { category, entityType, requestType });

      // Create a new vocabulary request entry for this system/hardcoded item
      const insertQuery = `
        INSERT INTO vocabulary_requests (
          category, value, requested_value, display_name, description,
          entity_type, request_type, status, requested_by, approved_by, created_at, approved_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *
      `;

      const result = await pool.query(insertQuery, [
        category,
        requested_value.trim(),
        requested_value.trim(),
        requested_value.trim(),
        description || `Modificat din sistem de către admin`,
        entityType,
        requestType,
        'approved', // Auto-approved since admin is making the change
        adminId,
        adminId, // Self-approved
        new Date().toISOString(),
        new Date().toISOString()
      ]);

      console.log('✅ Created new vocabulary request for system item:', result.rows[0]);

      return res.json({
        success: true,
        message: 'Element de vocabular actualizat cu succes',
        data: result.rows[0]
      });    } else {
      // This is a regular vocabulary_requests entry - update directly
      const updateQuery = `
        UPDATE vocabulary_requests 
        SET requested_value = $1, 
            value = $1,
            display_name = $1,
            description = $2,
            updated_at = $3
        WHERE id = $4
        RETURNING id, category, value, requested_value, display_name, description, 
                 status, created_at, updated_at, entity_type, request_type
      `;

      const result = await pool.query(updateQuery, [
        requested_value.trim(),
        description || '',
        new Date().toISOString(),
        id
      ]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Elementul de vocabular nu a fost găsit'
        });
      }

      console.log('✅ Updated vocabulary request:', result.rows[0]);

      // Ensure the response includes all necessary fields including category
      const updatedItem = result.rows[0];
      
      return res.json({
        success: true,
        message: 'Element de vocabular actualizat cu succes',
        data: {
          ...updatedItem,
          editable: true,
          source: 'vocabulary_requests'
        }
      });
    }
  } catch (error) {
    console.error('❌ Error updating vocabulary item:', error);
    res.status(500).json({
      success: false,
      error: 'Eroare la actualizarea elementului de vocabular',
      details: error.message
    });
  }
});

// Delete vocabulary item
router.delete('/vocabulary-items/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if the ID is from vocabulary_requests (direct delete) or from other sources (mark as override)
    if (id.includes('__') || id.includes('_')) {
      // This is a generated ID from other tables or hardcoded values
      // Parse the ID to extract category information (same logic as PUT)
      const parts = id.split('_');
      let category = 'unknown';
      let entityType = 'unknown';
      let requestType = 'unknown';
      
      if (parts.length >= 2) {
        if (parts[0] === 'production' && parts[1] === 'genre') {
          category = 'production_genre';
          entityType = 'production';
          requestType = 'genre';
        } else if (parts[0] === 'production' && parts[1] === 'production') {
          category = 'production_production_type';
          entityType = 'production';
          requestType = 'type';
        } else if (parts[0] === 'production' && parts[1] === 'language') {
          category = 'production_language';
          entityType = 'production';
          requestType = 'language';
        } else if (parts[0] === 'work' && parts[1] === 'category') {
          category = 'work_category';
          entityType = 'work';
          requestType = 'category';
        } else if (parts[0] === 'work' && parts[1] === 'genre') {
          category = 'work_genre';
          entityType = 'work';
          requestType = 'genre';
        } else if (parts[0] === 'work' && parts[1] === 'language') {
          category = 'work_language';
          entityType = 'work';
          requestType = 'language';
        } else if (parts[0] === 'person' && parts[1] === 'profession') {
          category = 'person_profession';
          entityType = 'person';
          requestType = 'profession';
        } else if (parts[0] === 'person' && parts[1] === 'qualification') {
          category = 'person_qualification';
          entityType = 'person';
          requestType = 'qualification';
        } else if (parts[0] === 'person' && parts[1] === 'country') {
          category = 'person_country';
          entityType = 'person';
          requestType = 'country';
        } else if (parts[0] === 'institution' && parts[1] === 'type') {
          category = 'institution_type';
          entityType = 'institution';
          requestType = 'type';
        } else if (parts[0] === 'location' && parts[1] === 'city') {
          category = 'location_city';
          entityType = 'location';
          requestType = 'city';
        } else {
          category = `${parts[0]}_${parts[1]}`;
          entityType = parts[0];
          requestType = parts[1];
        }
      }

      // Create a "deletion override" entry in vocabulary_requests
      // This will effectively hide the system/hardcoded item
      const insertQuery = `
        INSERT INTO vocabulary_requests (
          category, value, requested_value, display_name, description,
          entity_type, request_type, status, requested_by, approved_by, 
          created_at, approved_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *
      `;

      const originalValue = id.split('_').slice(2, -1).join('_'); // Extract original value from ID
      const result = await pool.query(insertQuery, [
        category,
        `DELETED_${originalValue}`,
        `DELETED_${originalValue}`,
        `ȘTERS: ${originalValue}`,
        `Element șters din sistem de către admin`,
        entityType,
        requestType,
        'deleted', // Special status to mark as deleted override
        req.user.id,
        req.user.id,
        new Date().toISOString(),
        new Date().toISOString()
      ]);

      console.log('✅ Created deletion override for system item:', result.rows[0]);

      return res.json({
        success: true,
        message: 'Element de vocabular șters cu succes',
        data: result.rows[0]
      });

    } else {
      // This is a regular vocabulary_requests entry - delete directly
      const result = await pool.query(`
        DELETE FROM vocabulary_requests
        WHERE id = $1 AND status = 'approved'
        RETURNING *
      `, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Elementul nu a fost găsit sau nu poate fi șters'
        });
      }

      console.log('✅ Deleted vocabulary request:', result.rows[0]);

      return res.json({
        success: true,
        message: 'Element șters cu succes',
        data: result.rows[0]
      });
    }

  } catch (error) {
    console.error('❌ Error deleting vocabulary item:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Eroare la ștergerea elementului',
      details: error.message
    });
  }
});

// ============= NOTIFICATIONS MANAGEMENT =============

// Get admin notifications
router.get('/notifications', async (req, res) => {  try {
    const { status = 'all', type = 'all', page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    let whereClause = 'WHERE 1=1';
    let params = [];
    
    console.log('🔍 Notifications debug:', {
      userId: req.user.id,
      userIdType: typeof req.user.id,
      params: params
    });

    if (status !== 'all') {
      whereClause += ` AND status = $${params.length + 1}`;
      params.push(status);
    }

    if (type !== 'all') {
      whereClause += ` AND type = $${params.length + 1}`;      params.push(type);
    }
    
    const query = `
      SELECT 
        an.*,
        du.first_name || ' ' || du.last_name as created_by_name,
        du.email as created_by_email
      FROM admin_notifications an
      LEFT JOIN __users du ON an.created_by = du.id
      ${whereClause}
      ORDER BY 
        CASE WHEN an.status = 'unread' THEN 0 ELSE 1 END,
        CASE an.priority 
          WHEN 'urgent' THEN 0 
          WHEN 'high' THEN 1 
          WHEN 'normal' THEN 2 
          WHEN 'low' THEN 3 
        END,
        an.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    params.push(limit, offset);
    const result = await pool.query(query, params);    // Get counts by status
    const countsQuery = `
      SELECT 
        status,
        COUNT(*) as count
      FROM admin_notifications 
      GROUP BY status
    `;
    const countsResult = await pool.query(countsQuery);

    const statusCounts = countsResult.rows.reduce((acc, row) => {
      acc[row.status] = parseInt(row.count);
      return acc;
    }, { unread: 0, read: 0, dismissed: 0 });

    res.json({
      success: true,
      data: result.rows,
      counts: statusCounts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch notifications' });
  }
});

// Mark notification as read
router.post('/notifications/:id/read', async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query(`
      UPDATE admin_notifications 
      SET status = 'read', read_at = NOW()
      WHERE id = $1
    `, [id]);

    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ success: false, error: 'Failed to mark notification as read' });
  }
});

// Mark all notifications as read
router.post('/notifications/mark-all-read', async (req, res) => {
  try {
    await pool.query(`
      UPDATE admin_notifications 
      SET status = 'read', read_at = NOW()
      WHERE status = 'unread'
    `);

    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ success: false, error: 'Failed to mark all notifications as read' });
  }
});

// ============= CONTENT APPROVAL MANAGEMENT =============

// Get content approval requests
router.get('/content-approvals', async (req, res) => {
  try {
    const { status = 'all', content_type = 'all', page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];

    const conditions = [];
    if (status !== 'all') {
      conditions.push(`car.status = $${params.length + 1}`);
      params.push(status);
    }

    if (content_type !== 'all') {
      conditions.push(`car.content_type = $${params.length + 1}`);
      params.push(content_type);
    }

    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    const query = `
      SELECT 
        car.*,
        du_submitter.first_name || ' ' || du_submitter.last_name as submitter_name,
        du_submitter.email as submitter_email,
        du_reviewer.first_name || ' ' || du_reviewer.last_name as reviewer_name,
        i.name as submitter_institution
      FROM content_approval_requests car
      LEFT JOIN __users du_submitter ON car.submitted_by = du_submitter.id
      LEFT JOIN __users du_reviewer ON car.reviewed_by = du_reviewer.id
      LEFT JOIN __institution i ON du_submitter.institution_id = i.id
      ${whereClause}
      ORDER BY car.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;



    params.push(limit, offset);
    const result = await pool.query(query, params);

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM content_approval_requests car ${whereClause}`;
    const countParams = status !== 'all' || content_type !== 'all' ? 
      params.slice(0, params.length - 2) : [];
    
    const countResult = await pool.query(countQuery, countParams);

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
    console.error('Error fetching content approval requests:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch content approval requests' });
  }
});

// Approve content
router.post('/content-approvals/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const { review_notes } = req.body;
    const adminId = req.user.id;

    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Get the approval request
      const requestResult = await client.query(`
        SELECT * FROM content_approval_requests WHERE id = $1
      `, [id]);

      if (requestResult.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Approval request not found' });
      }

      const request = requestResult.rows[0];
      const contentData = request.content_data;

      // Insert or update the actual content based on type
      let insertedId = request.content_id;
        if (request.content_type === 'person') {
        if (request.is_update && request.content_id) {
          // Update existing person
          await client.query(`
            UPDATE __person SET
              first_name = $1, last_name = $2, birth_year = $3, death_year = $4,
              birth_place = $5, biography = $6, image_url = $7, updated_at = NOW()
            WHERE id = $8
          `, [
            contentData.first_name, contentData.last_name, contentData.birth_year,
            contentData.death_year, contentData.birth_place, contentData.biography,
            contentData.image_url, request.content_id
          ]);
        } else {
          // Insert new person
          const insertResult = await client.query(`
            INSERT INTO __person (first_name, last_name, birth_year, death_year, birth_place, biography, image_url)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id
          `, [
            contentData.first_name, contentData.last_name, contentData.birth_year,
            contentData.death_year, contentData.birth_place, contentData.biography,
            contentData.image_url
          ]);
          insertedId = insertResult.rows[0].id;
        }
      }
      // Add similar logic for work, production, institution...

      // Update approval request status
      await client.query(`
        UPDATE content_approval_requests 
        SET status = 'approved', reviewed_by = $1, review_notes = $2, approved_at = NOW()
        WHERE id = $3
      `, [adminId, review_notes, id]);

      // Update notification
      await client.query(`
        UPDATE admin_notifications 
        SET status = 'read', read_at = NOW()
        WHERE related_entity_type = 'content_approval_request' AND related_entity_id = $1
      `, [id]);

      await client.query('COMMIT');

      res.json({ 
        success: true, 
        message: 'Content approved successfully',
        content_id: insertedId
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error approving content:', error);
    res.status(500).json({ success: false, error: 'Failed to approve content' });
  }
});

// Reject content approval
router.post('/content-approvals/:id/reject', async (req, res) => {
  try {
    const { id } = req.params;
    const { review_notes } = req.body;
    const adminId = req.user.id;

    await pool.query(`
      UPDATE content_approval_requests 
      SET status = 'rejected', reviewed_by = $1, review_notes = $2
      WHERE id = $3
    `, [adminId, review_notes, id]);

    // Update notification
    await pool.query(`
      UPDATE admin_notifications 
      SET status = 'read', read_at = NOW()
      WHERE related_entity_type = 'content_approval_request' AND related_entity_id = $1
    `, [id]);

    res.json({ success: true, message: 'Content rejected' });
  } catch (error) {
    console.error('Error rejecting content:', error);
    res.status(500).json({ success: false, error: 'Failed to reject content' });  }
});

// ============= BLOG MANAGEMENT =============

// Get all blog posts for admin (including drafts and all statuses)
router.get('/blog/posts', async (req, res) => {
  try {
    console.log('📝 Admin blog posts endpoint called with query:', req.query);
    console.log('📝 Admin user:', req.user?.email);
    
    const { page = 1, limit = 10, status, category, search } = req.query;
    const offset = (page - 1) * limit;
    let whereClause = "1=1";
    const params = [];
    let paramCount = 0;
    
    console.log('🔍 Initial filters - status:', status, 'category:', category, 'search:', search);
    
    if (status && status !== 'all') {
      paramCount++;
      whereClause += ` AND bp.status = $${paramCount}`;
      params.push(status);
      console.log('📋 Status filter applied:', status);
    }
    
    if (category && category !== 'all') {
      paramCount++;
      whereClause += ` AND bc.slug = $${paramCount}`;
      params.push(category);
    }
    
    if (search) {
      paramCount++;
      whereClause += ` AND (bp.title ILIKE $${paramCount} OR bp.excerpt ILIKE $${paramCount})`;
      params.push(`%${search}%`);
    }
    
    // Add pagination params
    params.push(limit, offset);

    console.log('🔍 Final WHERE clause:', whereClause);
    console.log('🔍 Final params:', params);
    console.log('🔍 Param count:', paramCount);
    
    // Use a safer query that handles potential user join issues
    const fullQuery = `
      SELECT bp.id, bp.title, bp.slug, bp.excerpt, bp.content, bp.featured_image,
             bp.status, bp.is_featured, bp.tags, bp.created_at, bp.published_at, 
             bp.view_count, bp.author_id,
             bc.id as category_id, bc.name as category_name, bc.slug as category_slug,
             COALESCE(
               CASE 
                 WHEN u.first_name IS NOT NULL AND u.last_name IS NOT NULL 
                 THEN u.first_name || ' ' || u.last_name
                 WHEN u.email IS NOT NULL THEN u.email
                 ELSE 'Unknown Author'
               END, 
               'Unknown Author'
             ) as author_name
      FROM blog_posts bp
      LEFT JOIN blog_categories bc ON bp.category_id = bc.id
      LEFT JOIN __users u ON bp.author_id = u.id
      WHERE ${whereClause}
      ORDER BY bp.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;
    
    console.log('🔍 Executing SQL query:', fullQuery);
    const result = await pool.query(fullQuery, params);

    console.log('🔍 Query result rows:', result.rows.length);
    
    // Get total count
    const countResult = await pool.query(`
      SELECT COUNT(*) as total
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
    
    console.log('✅ Admin blog posts response sent:', {
      success: true,
      postsCount: result.rows.length,
      total: countResult.rows[0].total
    });
  } catch (error) {
    console.error('❌ Error fetching admin blog posts:', error);
    console.error('❌ Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      stack: error.stack
    });
    res.status(500).json({
      success: false,
      error: 'Failed to fetch blog posts',
      details: error.message
    });
  }
});

// Get single blog post by ID for admin
router.get('/blog/posts/:id', async (req, res) => {
  try {
    const { id } = req.params;
      const result = await pool.query(`
      SELECT bp.*, 
             bc.name as category_name, bc.slug as category_slug, bc.color as category_color,
             u.first_name || ' ' || u.last_name as author_name,
             u.email as author_email
      FROM blog_posts bp
      LEFT JOIN blog_categories bc ON bp.category_id = bc.id
      LEFT JOIN __users u ON bp.author_id = u.id
      WHERE bp.id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Blog post not found'
      });
    }
    
    // Get gallery images for the blog post
    const galleryResult = await pool.query(`
      SELECT bpi.image_id as id, bpi.title, bpi.description, bpi.rank,
             df.filename_download, df.title as file_title, df.type, df.filesize
      FROM blog_post_images bpi
      LEFT JOIN directus_files df ON bpi.image_id = df.id::text
      WHERE bpi.blog_post_id = $1
      ORDER BY bpi.rank ASC
    `, [id]);
    
    const blogPost = result.rows[0];
    blogPost.gallery_images = galleryResult.rows || [];
    
    res.json({
      success: true,
      data: blogPost
    });
  } catch (error) {
    console.error('❌ Error fetching blog post:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch blog post'
    });
  }
});

// Create new blog post
router.post('/blog/posts', async (req, res) => {
  try {
    const { 
      title, slug, excerpt, content, category_id, tags, 
      status = 'draft', is_featured = false, featured_image, author_id,
      gallery_images = [] 
    } = req.body;
    
    console.log('📝 Creating blog post with gallery images:', gallery_images?.length || 0);
    
    // Generate slug if not provided
    const finalSlug = slug || title.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim('-');
    
    const published_at = status === 'published' ? new Date() : null;    const result = await pool.query(`
      INSERT INTO blog_posts (title, slug, excerpt, content, category_id, tags, 
                             status, is_featured, featured_image, author_id, published_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `, [title, finalSlug, excerpt, content, category_id, tags, 
        status, is_featured, featured_image, author_id, published_at]);
    
    const blogPost = result.rows[0];
    console.log('✅ Blog post created with ID:', blogPost.id);
    
    // Handle gallery images if provided
    if (gallery_images && gallery_images.length > 0) {
      console.log('📸 Processing gallery images for blog post:', blogPost.id);
      
      for (let i = 0; i < gallery_images.length; i++) {
        const image = gallery_images[i];
        if (image.id) { // image.id is the directus_files ID
          await pool.query(`
            INSERT INTO blog_post_images (blog_post_id, image_id, title, description, rank)
            VALUES ($1, $2, $3, $4, $5)
          `, [blogPost.id, image.id, image.title || '', image.description || '', i + 1]);
          
          console.log('📸 Added gallery image:', image.id);
        }
      }
    }
    
    res.json({
      success: true,
      data: blogPost,
      message: 'Blog post created successfully'
    });
  } catch (error) {
    console.error('❌ Error creating blog post:', error);
    if (error.code === '23505') { // Unique constraint violation
      res.status(400).json({
        success: false,
        error: 'A blog post with this slug already exists'
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to create blog post'
      });
    }
  }
});

// Update blog post
router.put('/blog/posts/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      title, slug, excerpt, content, category_id, tags, 
      status, is_featured, featured_image, gallery_images = []
    } = req.body;
    
    console.log('📝 Updating blog post', id, 'with gallery images:', gallery_images?.length || 0);
    
    // If status is being changed to published and it wasn't published before, set published_at
    const currentPost = await pool.query('SELECT status FROM blog_posts WHERE id = $1', [id]);
    const published_at = (status === 'published' && currentPost.rows[0]?.status !== 'published') 
      ? new Date() : undefined;
    
    let updateQuery = `
      UPDATE blog_posts 
      SET title = $1, slug = $2, excerpt = $3, content = $4, category_id = $5, 
          tags = $6, status = $7, is_featured = $8, featured_image = $9, updated_at = NOW()
    `;
    
    let params = [title, slug, excerpt, content, category_id, tags, status, is_featured, featured_image];
    
    if (published_at !== undefined) {
      updateQuery += `, published_at = $${params.length + 1}`;
      params.push(published_at);
    }
    
    updateQuery += ` WHERE id = $${params.length + 1} RETURNING *`;
    params.push(id);
    
    const result = await pool.query(updateQuery, params);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Blog post not found'
      });
    }
    
    // Handle gallery images update
    if (gallery_images !== undefined) {
      console.log('📸 Updating gallery images for blog post:', id);
      
      // Remove existing gallery images
      await pool.query('DELETE FROM blog_post_images WHERE blog_post_id = $1', [id]);
      
      // Add new gallery images
      if (gallery_images.length > 0) {
        for (let i = 0; i < gallery_images.length; i++) {
          const image = gallery_images[i];
          if (image.id) { // image.id is the directus_files ID
            await pool.query(`
              INSERT INTO blog_post_images (blog_post_id, image_id, title, description, rank)
              VALUES ($1, $2, $3, $4, $5)
            `, [id, image.id, image.title || '', image.description || '', i + 1]);
            
            console.log('📸 Updated gallery image:', image.id);
          }
        }
      }
    }
    
    res.json({
      success: true,
      data: result.rows[0],
      message: 'Blog post updated successfully'
    });
  } catch (error) {
    console.error('❌ Error updating blog post:', error);
    if (error.code === '23505') { // Unique constraint violation
      res.status(400).json({
        success: false,
        error: 'A blog post with this slug already exists'
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Failed to update blog post'
      });
    }
  }
});

// Delete blog post
router.delete('/blog/posts/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query('DELETE FROM blog_posts WHERE id = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Blog post not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0],
      message: 'Blog post deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error deleting blog post:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete blog post'
    });
  }
});

// Associate gallery images with blog post
router.post('/blog/posts/:id/gallery', async (req, res) => {
  try {
    const { id } = req.params;
    const { gallery_images = [] } = req.body;
    
    console.log('📸 Associating gallery images with blog post:', id, 'images count:', gallery_images.length);
    
    // Verify blog post exists
    const postCheck = await pool.query('SELECT id FROM blog_posts WHERE id = $1', [id]);
    if (postCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Blog post not found'
      });
    }
    
    // Remove existing gallery images for this post
    await pool.query('DELETE FROM blog_post_images WHERE blog_post_id = $1', [id]);
    
    // Add new gallery images
    const addedImages = [];
    if (gallery_images.length > 0) {
      for (let i = 0; i < gallery_images.length; i++) {
        const image = gallery_images[i];
        if (image.image_id) {
          const result = await pool.query(`
            INSERT INTO blog_post_images (blog_post_id, image_id, title, description, rank)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *
          `, [id, image.image_id, image.title || '', image.description || '', i + 1]);
          
          addedImages.push(result.rows[0]);
          console.log('📸 Added gallery image:', image.image_id, 'to post:', id);
        }
      }
    }
    
    res.json({
      success: true,
      data: addedImages,
      message: `Successfully associated ${addedImages.length} images with blog post`
    });
  } catch (error) {
    console.error('❌ Error associating gallery images:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to associate gallery images with blog post'
    });
  }
});

// Get gallery images for blog post
router.get('/blog/posts/:id/gallery', async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log('📸 Getting gallery images for blog post:', id);
    
    const galleryResult = await pool.query(`
      SELECT bpi.image_id as id, bpi.title, bpi.description, bpi.rank,
             df.filename_download, df.title as file_title, df.type, df.filesize
      FROM blog_post_images bpi
      LEFT JOIN directus_files df ON bpi.image_id = df.id::text
      WHERE bpi.blog_post_id = $1
      ORDER BY bpi.rank ASC
    `, [id]);
    
    res.json({
      success: true,
      data: galleryResult.rows,
      message: 'Gallery images retrieved successfully'
    });
  } catch (error) {
    console.error('❌ Error fetching blog post gallery:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch gallery images'
    });
  }
});

// Publish blog post
router.patch('/blog/posts/:id/publish', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      UPDATE blog_posts 
      SET status = 'published', published_at = COALESCE(published_at, NOW()), updated_at = NOW()
      WHERE id = $1 
      RETURNING *
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Blog post not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0],
      message: 'Blog post published successfully'
    });
  } catch (error) {
    console.error('❌ Error publishing blog post:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to publish blog post'
    });
  }
});

// Unpublish blog post
router.patch('/blog/posts/:id/unpublish', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      UPDATE blog_posts 
      SET status = 'draft', updated_at = NOW()
      WHERE id = $1 
      RETURNING *
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Blog post not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0],
      message: 'Blog post unpublished successfully'
    });
  } catch (error) {
    console.error('❌ Error unpublishing blog post:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to unpublish blog post'
    });
  }
});

// Get blog categories for admin
router.get('/blog/categories', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT bc.id, bc.name, bc.slug, bc.description, bc.color,
             COUNT(bp.id) as total_posts,
             COUNT(CASE WHEN bp.status = 'published' THEN 1 END) as published_posts
      FROM blog_categories bc
      LEFT JOIN blog_posts bp ON bc.category_id = bp.id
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

// Get blog statistics
router.get('/blog/stats', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        COUNT(*) as totalPosts,
        COUNT(CASE WHEN status = 'published' THEN 1 END) as publishedPosts,
        COUNT(CASE WHEN status = 'draft' THEN 1 END) as draftPosts,
        SUM(view_count) as totalViews,
        (SELECT COUNT(*) FROM blog_categories) as totalCategories
      FROM blog_posts
    `);
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Error fetching blog stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch blog statistics'
    });
  }
});

// ============= HOMEPAGE MANAGEMENT =============

// Upload image endpoint
router.post('/upload', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const { originalname, mimetype, buffer } = req.file;
    const filename = `${Date.now()}-${originalname}`;

    // Store in directus_files table
    const result = await pool.query(`
      INSERT INTO directus_files (id, filename_download, filename_disk, title, type, filesize, uploaded_by, uploaded_on, storage)
      VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, NOW(), 'local')
      RETURNING id, filename_download, filename_disk
    `, [
      originalname,
      filename,
      originalname,
      mimetype,
      buffer.length,
      req.user.id
    ]);

    // Save file to uploads directory (in a real app, you'd save to filesystem or cloud storage)
    const fs = require('fs');
    const path = require('path');
    const uploadsDir = path.join(__dirname, '../uploads');
    
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    fs.writeFileSync(path.join(uploadsDir, filename), buffer);

    res.json({
      success: true,
      data: {
        id: result.rows[0].id,
        filename: result.rows[0].filename_download,
        url: `/uploads/${filename}`
      }
    });

  } catch (error) {
    console.error('❌ Error uploading file:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to upload file'
    });
  }
});

// Get homepage settings
router.get('/homepage/settings', async (req, res) => {
  try {
    console.log('🏠 Getting homepage settings for admin');    // Create table if it doesn't exist (ensure header title columns exist)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS homepage_settings (
        id SERIAL PRIMARY KEY,
        hero_background_image VARCHAR(500),
        logo_url VARCHAR(500),
        header_title VARCHAR(255) DEFAULT 'Repertoriul Digital',
        header_subtitle VARCHAR(255) DEFAULT 'Spectacole teatrale și muzicale',
        use_separate_pages BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )    `);

    // Ensure header title columns exist for existing table
    await pool.query(`
      ALTER TABLE homepage_settings 
      ADD COLUMN IF NOT EXISTS header_title VARCHAR(255) DEFAULT 'Repertoriul Digital',
      ADD COLUMN IF NOT EXISTS header_subtitle VARCHAR(255) DEFAULT 'Spectacole teatrale și muzicale',
      ADD COLUMN IF NOT EXISTS use_separate_pages BOOLEAN DEFAULT false
    `);

    // Get or create settings
    let result = await pool.query('SELECT * FROM homepage_settings WHERE id = 1');
    console.log('🏠 Current settings from DB:', result.rows);
      if (result.rows.length === 0) {
      // Create default settings with actual image paths and header titles
      console.log('🏠 Creating default settings');      result = await pool.query(`
        INSERT INTO homepage_settings (id, hero_background_image, logo_url, header_title, header_subtitle, use_separate_pages) 
        VALUES (1, '/assets/images/production.png', '/assets/images/logo_inp_directia_patrimoniului_digital.jpg', 'Repertoriul Digital', 'Spectacole teatrale și muzicale', false) 
        RETURNING *
      `);
      console.log('🏠 Created settings:', result.rows[0]);
    } else {
      // Update existing settings if they have old values or missing header titles
      const currentSettings = result.rows[0];      if (currentSettings.hero_background_image === '/assets/images/bg-hero.jpg' || 
          currentSettings.logo_url === '/assets/images/logo.png' ||
          !currentSettings.header_title || !currentSettings.header_subtitle ||
          currentSettings.use_separate_pages === null || currentSettings.use_separate_pages === undefined) {
        console.log('🏠 Updating old settings to correct defaults');
        result = await pool.query(`
          UPDATE homepage_settings 
          SET hero_background_image = COALESCE(NULLIF(hero_background_image, '/assets/images/bg-hero.jpg'), '/assets/images/production.png'),
              logo_url = COALESCE(NULLIF(logo_url, '/assets/images/logo.png'), '/assets/images/logo_inp_directia_patrimoniului_digital.jpg'),
              header_title = COALESCE(header_title, 'Repertoriul Digital'),
              header_subtitle = COALESCE(header_subtitle, 'Spectacole teatrale și muzicale'),
              use_separate_pages = COALESCE(use_separate_pages, false),
              updated_at = CURRENT_TIMESTAMP
          WHERE id = 1 
          RETURNING *
        `);
        console.log('🏠 Updated settings:', result.rows[0]);
      }
    }

    console.log('🏠 Returning settings:', result.rows[0]);
    res.json({
      success: true,
      data: result.rows[0]
    });

  } catch (error) {
    console.error('❌ Error fetching homepage settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch homepage settings'
    });
  }
});

// Update homepage settings
router.put('/homepage/settings', async (req, res) => {
  try {    const { hero_background_image, logo_url, header_title, header_subtitle, use_separate_pages } = req.body;
    console.log('🏠 Updating homepage settings:', { hero_background_image, logo_url, header_title, header_subtitle, use_separate_pages });    // Create table if it doesn't exist with header title columns
    await pool.query(`
      CREATE TABLE IF NOT EXISTS homepage_settings (
        id SERIAL PRIMARY KEY,
        hero_background_image VARCHAR(500),
        logo_url VARCHAR(500),
        header_title VARCHAR(255) DEFAULT 'Repertoriul Digital',
        header_subtitle VARCHAR(255) DEFAULT 'Spectacole teatrale și muzicale',
        use_separate_pages BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Ensure header title columns exist for existing table
    await pool.query(`
      ALTER TABLE homepage_settings 
      ADD COLUMN IF NOT EXISTS header_title VARCHAR(255) DEFAULT 'Repertoriul Digital',
      ADD COLUMN IF NOT EXISTS header_subtitle VARCHAR(255) DEFAULT 'Spectacole teatrale și muzicale',
      ADD COLUMN IF NOT EXISTS use_separate_pages BOOLEAN DEFAULT false
    `);

    const result = await pool.query(`
      INSERT INTO homepage_settings (id, hero_background_image, logo_url, header_title, header_subtitle, use_separate_pages, updated_at)
      VALUES (1, $1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
      ON CONFLICT (id) DO UPDATE SET        hero_background_image = EXCLUDED.hero_background_image,
        logo_url = EXCLUDED.logo_url,
        header_title = EXCLUDED.header_title,
        header_subtitle = EXCLUDED.header_subtitle,
        use_separate_pages = EXCLUDED.use_separate_pages,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `, [hero_background_image, logo_url, header_title, header_subtitle, use_separate_pages]);

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Homepage settings updated successfully'
    });
  } catch (error) {
    console.error('❌ Error updating homepage settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update homepage settings'
    });
  }
});

// ============= ADMIN CONFIGURATION =============

// Get admin configuration (for checking permissions)
router.get('/config', async (req, res) => {
  try {
    console.log('⚙️ Getting admin configuration');
    
    res.json({
      success: true,
      data: {
        defaultAdminEmail: config.DEFAULT_ADMIN.email
      }
    });
  } catch (error) {
    console.error('❌ Error fetching admin configuration:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch admin configuration'
    });
  }
});

// ============= DATABASE SYNCHRONIZATION =============

// Create connection pool for old database (REDACTED)
const { Pool } = require('pg');
const oldDbPool = new Pool({
  host: process.env.DB_HOST || '194.102.35.244',
  port: process.env.DB_PORT || 5432,
  database: 'REDACTED', // Old database
  user: process.env.DB_USER || 'REDACTED',
  password: process.env.DB_PASSWORD || 'REDACTED',
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  max: 5, // Limit connections
  connectionTimeoutMillis: 5000
});

console.log('🔌 Old database pool configured for: REDACTED on', process.env.DB_HOST || '194.102.35.244');

// Analyze differences between old and new databases
router.get('/sync/analyze', async (req, res) => {
  try {
    console.log('🔍 Analyzing database differences between REDACTED and REDACTED_v2...');
      // Test connection to old database first
    try {
      console.log('🔍 Testing connection to old database (REDACTED)...');
      const testResult = await oldDbPool.query('SELECT current_database() as db, current_schema() as schema, version() as version');
      console.log('✅ Connected to old database:', testResult.rows[0].db);
      console.log('   Schema:', testResult.rows[0].schema);
      console.log('   PostgreSQL version:', testResult.rows[0].version.split(',')[0]);
      
      // List all tables in the old database
      const tablesResult = await oldDbPool.query(`
        SELECT table_name, 
               (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name AND table_schema = 'public') as column_count
        FROM information_schema.tables t
        WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
        ORDER BY table_name
      `);
      console.log('📋 Tables in old database:');
      tablesResult.rows.forEach(row => {
        console.log(`   - ${row.table_name} (${row.column_count} columns)`);      });
      
    } catch (connError) {
      console.error('❌ Failed to connect to old database (REDACTED):', connError.message);
      console.error('   Full error:', connError);
      return res.status(500).json({
        success: false,
        error: 'Nu se poate conecta la baza veche REDACTED: ' + connError.message
      });
    }
      // Auto-detect table names from the old database
    console.log('🔎 Fetching ALL tables from old database REDACTED...');
    const allTablesResult = await oldDbPool.query(`
      SELECT table_name, table_schema
      FROM information_schema.tables 
      WHERE table_type = 'BASE TABLE'
      ORDER BY table_schema, table_name
    `);
    
    console.log('📋 ALL TABLES in REDACTED:', allTablesResult.rows);
    console.log('📋 Table count:', allTablesResult.rows.length);
    
    // Now filter for relevant tables
    const tableNamesResult = await oldDbPool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      AND (
        table_name LIKE '%person%' OR
        table_name LIKE '%institution%' OR
        table_name LIKE '%production%' OR
        table_name LIKE '%work%' OR
        table_name LIKE '%image%' OR
        table_name LIKE '%spectacol%' OR
        table_name LIKE '%lucrare%' OR
        table_name LIKE '%imagine%' OR
        table_name LIKE '%persoana%' OR
        table_name LIKE '%institutie%'
      )
      ORDER BY table_name
    `);
    
    console.log('🔍 Auto-detected relevant tables:', tableNamesResult.rows.map(r => r.table_name));
      // Map detected tables to our categories
    const detectedTables = tableNamesResult.rows.map(r => r.table_name);
    const tableMapping = {
      persons: detectedTables.find(t => t.includes('person')) || '__person',
      institutions: detectedTables.find(t => t.includes('institution')) || '__institution',
      productions: detectedTables.find(t => t.includes('production')) || '__production',
      works: detectedTables.find(t => t.includes('work')) || '__work',
      images: detectedTables.find(t => t.includes('image')) || '__images'
    };
    
    console.log('📋 Table mapping:', tableMapping);
      // ✅ FIX: Tabelele din baza veche sunt în schema 'postgis', nu 'public'
    // Folosim fully qualified names pentru citire: postgis.__person
    const tables = {
      persons: { oldTable: 'postgis.__person', newTable: '__person', idField: 'id' },
      institutions: { oldTable: 'postgis.__institution', newTable: '__institution', idField: 'id' },
      productions: { oldTable: 'postgis.__production', newTable: '__production', idField: 'id' },
      works: { oldTable: 'postgis.__work', newTable: '__work', idField: 'id' }
      // ❌ Removed images table - doesn't exist in old database
    };

    const results = {};

    for (const [key, config] of Object.entries(tables)) {
      try {        console.log(`📊 Analyzing ${key}...`);
        
        // Count in old database (exclude NULL IDs for consistency)
        const oldCountResult = await oldDbPool.query(
          `SELECT COUNT(*) as count FROM ${config.oldTable} WHERE ${config.idField} IS NOT NULL`
        );
        const oldCount = parseInt(oldCountResult.rows[0].count);
        console.log(`  Old DB (production_arts): ${oldCount} records in ${config.oldTable}`);

        // Count in new database (exclude NULL IDs for consistency)
        const newCountResult = await pool.query(
          `SELECT COUNT(*) as count FROM ${config.newTable} WHERE ${config.idField} IS NOT NULL`
        );
        const newCount = parseInt(newCountResult.rows[0].count);
        console.log(`  New DB (production_arts_v2): ${newCount} records in ${config.newTable}`);// Get IDs from old database
        const oldIdsResult = await oldDbPool.query(
          `SELECT ${config.idField} FROM ${config.oldTable} WHERE ${config.idField} IS NOT NULL ORDER BY ${config.idField}`
        );
        const oldIds = new Set(oldIdsResult.rows.map(r => r[config.idField]));

        // Get IDs from new database
        const newIdsResult = await pool.query(
          `SELECT ${config.idField} FROM ${config.newTable} WHERE ${config.idField} IS NOT NULL ORDER BY ${config.idField}`
        );
        const newIds = new Set(newIdsResult.rows.map(r => r[config.idField]));
          // 🔍 Check if there are NULL IDs
        const oldNullCheck = await oldDbPool.query(
          `SELECT COUNT(*) as null_count FROM ${config.oldTable} WHERE ${config.idField} IS NULL`
        );
        const newNullCheck = await pool.query(
          `SELECT COUNT(*) as null_count FROM ${config.newTable} WHERE ${config.idField} IS NULL`
        );
        if (oldNullCheck.rows[0].null_count > 0 || newNullCheck.rows[0].null_count > 0) {
          console.log(`  ⚠️ NULL IDs found: Old DB: ${oldNullCheck.rows[0].null_count}, New DB: ${newNullCheck.rows[0].null_count}`);
        }
        
        // 🔍 Check for duplicate IDs
        const oldDuplicateCheck = await oldDbPool.query(
          `SELECT ${config.idField}, COUNT(*) as dup_count 
           FROM ${config.oldTable} 
           WHERE ${config.idField} IS NOT NULL 
           GROUP BY ${config.idField} 
           HAVING COUNT(*) > 1 
           LIMIT 5`
        );
        const newDuplicateCheck = await pool.query(
          `SELECT ${config.idField}, COUNT(*) as dup_count 
           FROM ${config.newTable} 
           WHERE ${config.idField} IS NOT NULL 
           GROUP BY ${config.idField} 
           HAVING COUNT(*) > 1 
           LIMIT 5`
        );
        if (oldDuplicateCheck.rows.length > 0) {
          console.log(`  ⚠️ Duplicate IDs in Old DB:`, oldDuplicateCheck.rows);
        }
        if (newDuplicateCheck.rows.length > 0) {
          console.log(`  ⚠️ Duplicate IDs in New DB:`, newDuplicateCheck.rows);
        }

        // Log ID ranges for debugging
        const oldIdsArray = [...oldIds].sort((a, b) => a - b);
        const newIdsArray = [...newIds].sort((a, b) => a - b);
        console.log(`  📊 Old DB IDs: ${oldIdsArray.length} total, range: ${oldIdsArray[0]} to ${oldIdsArray[oldIdsArray.length - 1]}`);
        console.log(`  📊 New DB IDs: ${newIdsArray.length} total, range: ${newIdsArray[0]} to ${newIdsArray[newIdsArray.length - 1]}`);
        console.log(`  📊 Old DB first 10 IDs: [${oldIdsArray.slice(0, 10).join(', ')}]`);
        console.log(`  📊 New DB first 10 IDs: [${newIdsArray.slice(0, 10).join(', ')}]`);
        console.log(`  📊 Old DB last 10 IDs: [${oldIdsArray.slice(-10).join(', ')}]`);
        console.log(`  📊 New DB last 10 IDs: [${newIdsArray.slice(-10).join(', ')}]`);        // Calculate missing records (exist in old DB but not in new DB)
        const missingIds = [...oldIds].filter(id => !newIds.has(id));
        
        // Calculate extra records (exist in new DB but not in old DB)
        const extraIds = [...newIds].filter(id => !oldIds.has(id));
        
        // 🔍 DEBUG: Log extra IDs
        console.log(`  🔍 EXTRA IDS DEBUG for ${key}:`);
        console.log(`     - Count difference: ${newCount} - ${oldCount} = ${newCount - oldCount}`);
        console.log(`     - Old IDs Set size: ${oldIds.size}`);
        console.log(`     - New IDs Set size: ${newIds.size}`);
        console.log(`     - Extra IDs found: ${extraIds.length}`);
        if (extraIds.length > 0 && extraIds.length <= 20) {
          console.log(`     - Extra IDs list: [${extraIds.join(', ')}]`);
        } else if (extraIds.length > 20) {
          console.log(`     - First 10 extra IDs: [${extraIds.slice(0, 10).join(', ')}]`);
          console.log(`     - Last 10 extra IDs: [${extraIds.slice(-10).join(', ')}]`);
        }// If there are extra records, get their titles/names
        let extraItems = [];
        if (extraIds.length > 0) {
          try {
            // First, check what columns exist in the table
            const columnsQuery = `
              SELECT column_name 
              FROM information_schema.columns 
              WHERE table_name = $1 
              AND table_schema = 'public'
              ORDER BY ordinal_position
            `;
            const columnsResult = await pool.query(columnsQuery, [config.newTable]);
            const availableColumns = columnsResult.rows.map(r => r.column_name);
            console.log(`  📋 Available columns in ${config.newTable}:`, availableColumns);
              // Determine which field to use for title based on available columns
            let titleAlias, selectClause;
              if (key === 'works') {
              // For works, use COALESCE to try multiple columns in order
              const workColumns = ['title', 'title_ro', 'title_en', 'name_original', 'name_ro', 'name_en', 'original_title', 'name'];
              const availableWorkColumns = workColumns.filter(col => availableColumns.includes(col));
              if (availableWorkColumns.length > 0) {
                titleAlias = 'title';
                selectClause = `COALESCE(${availableWorkColumns.join(', ')}) as title`;
              } else {
                titleAlias = 'fallback_id';
                selectClause = `${config.idField}::text as fallback_id`;
              }
            } else if (key === 'productions') {
              // For productions, use COALESCE to try multiple columns in order
              const prodColumns = ['title_ro', 'title_en', 'title', 'name_ro', 'name_en', 'name_original', 'original_title'];
              const availableProdColumns = prodColumns.filter(col => availableColumns.includes(col));
              if (availableProdColumns.length > 0) {
                titleAlias = 'title';
                selectClause = `COALESCE(${availableProdColumns.join(', ')}) as title`;
              } else {
                titleAlias = 'fallback_id';
                selectClause = `${config.idField}::text as fallback_id`;
              }
            }else if (key === 'persons') {
              // For persons, concatenate first_name and last_name if available
              if (availableColumns.includes('first_name') && availableColumns.includes('last_name')) {
                titleAlias = 'full_name';
                selectClause = "CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, '')) as full_name";
              } else if (availableColumns.includes('name')) {
                titleAlias = 'name';
                selectClause = 'name';
              } else {
                titleAlias = 'fallback_id';
                selectClause = `${config.idField}::text as fallback_id`;
              }
            } else if (key === 'institutions') {
              // For institutions, try name_ro, then name
              if (availableColumns.includes('name_ro')) {
                titleAlias = 'name_ro';
                selectClause = 'name_ro as name_ro';
              } else if (availableColumns.includes('name')) {
                titleAlias = 'name';
                selectClause = 'name';
              } else {
                titleAlias = 'fallback_id';
                selectClause = `${config.idField}::text as fallback_id`;
              }
            } else {
              titleAlias = 'fallback_id';
              selectClause = `${config.idField}::text as fallback_id`;
            }
            
            // Query the new database to get titles of extra items
            const extraItemsQuery = `
              SELECT ${config.idField}, ${selectClause} 
              FROM ${config.newTable} 
              WHERE ${config.idField} = ANY($1::int[])
              ORDER BY ${config.idField}
              LIMIT 50
            `;
            console.log(`  🔍 Querying extra items for ${key} using field: ${selectClause}`);
            console.log(`  📍 Will access result using alias: ${titleAlias}`);
            const extraItemsResult = await pool.query(extraItemsQuery, [extraIds]);
            console.log(`  📦 Raw query result rows:`, extraItemsResult.rows);
            extraItems = extraItemsResult.rows.map(row => ({
              id: row[config.idField],
              title: row[titleAlias] || `ID: ${row[config.idField]}`
            }));
            console.log(`  📌 Found ${extraItems.length} extra items in new DB:`, extraItems.map(i => `${i.id}: ${i.title}`).join(', '));
          } catch (extraError) {
            console.error(`  ⚠️ Error fetching extra items for ${key}:`, extraError.message);
            console.error(`  Full error:`, extraError);
          }
        }

        results[key] = {
          oldDb: oldCount,
          newDb: newCount,
          missing: missingIds.length,
          missingIds: missingIds.slice(0, 10), // Sample of first 10 missing IDs
          extra: extraIds.length, // Count of extra items in new DB
          extraItems: extraItems // Array of extra items with titles
        };

        console.log(`✅ ${key}: ${oldCount} în old DB, ${newCount} în new DB, ${missingIds.length} lipsesc, ${extraIds.length} în plus`);
      } catch (error) {
        console.error(`❌ Error analyzing ${key}:`, error.message);
        results[key] = {
          oldDb: 0,
          newDb: 0,
          missing: 0,
          error: error.message
        };
      }    }

    // Log final results before sending to client
    console.log('\n📤 FINAL RESULTS TO SEND:');
    Object.entries(results).forEach(([key, stats]) => {
      console.log(`\n  ${key}:`);
      console.log(`    - extra: ${stats.extra}`);
      console.log(`    - extraItems length: ${stats.extraItems?.length}`);
      console.log(`    - extraItems:`, JSON.stringify(stats.extraItems, null, 2));
    });

    const responseData = {
      timestamp: new Date().toISOString(),
      tables: results
    };
    
    console.log('\n📤 COMPLETE RESPONSE:', JSON.stringify(responseData, null, 2));

    res.json({
      success: true,
      data: responseData
    });
  } catch (error) {
    console.error('💥 Error analyzing database differences:', error);
    res.status(500).json({
      success: false,
      error: 'Eroare la analiza diferențelor: ' + error.message
    });
  }
});

// Synchronize data from old database to new database
router.post('/sync/execute', async (req, res) => {
  try {
    const { tables: tablesToSync } = req.body;

    if (!tablesToSync || !Array.isArray(tablesToSync) || tablesToSync.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Trebuie să specifici tabelele pentru sincronizare'
      });
    }

    console.log('🔄 Starting database synchronization for tables:', tablesToSync);    const tableConfigs = {
      persons: { 
        oldTable: 'postgis.__person',  // ✅ Added postgis schema prefix
        newTable: '__person', 
        idField: 'id',
        excludeFields: ['created_at', 'updated_at'] // Don't copy timestamps
      },
      institutions: { 
        oldTable: 'postgis.__institution',  // ✅ Added postgis schema prefix
        newTable: '__institution', 
        idField: 'id',
        excludeFields: ['created_at', 'updated_at']
      },
      productions: { 
        oldTable: 'postgis.__production',  // ✅ Added postgis schema prefix
        newTable: '__production', 
        idField: 'id',
        excludeFields: ['created_at', 'updated_at']
      },
      works: { 
        oldTable: 'postgis.__work',  // ✅ Added postgis schema prefix
        newTable: '__work', 
        idField: 'id',
        excludeFields: ['created_at', 'updated_at']
      }
      // ❌ Removed images table - doesn't exist in old database
    };

    const results = [];
    const startTime = Date.now();

    for (const tableKey of tablesToSync) {
      const config = tableConfigs[tableKey];
      if (!config) {
        console.warn(`⚠️ Unknown table: ${tableKey}`);
        continue;
      }

      try {
        console.log(`🔄 Syncing ${tableKey}...`);

        // Get existing IDs in new database
        const existingIdsResult = await pool.query(
          `SELECT ${config.idField} FROM ${config.newTable}`
        );
        const existingIds = new Set(existingIdsResult.rows.map(r => r[config.idField]));        // Get all columns from old table
        // Extract schema and table name from qualified name (e.g., 'postgis.__person')
        const [schema, tableName] = config.oldTable.includes('.') 
          ? config.oldTable.split('.') 
          : ['public', config.oldTable];
        
        const columnsResult = await oldDbPool.query(`
          SELECT column_name, data_type 
          FROM information_schema.columns 
          WHERE table_schema = $1 AND table_name = $2
          ORDER BY ordinal_position
        `, [schema, tableName]);

        const columns = columnsResult.rows
          .map(r => r.column_name)
          .filter(col => !config.excludeFields.includes(col));

        // Get records from old database that don't exist in new database
        const oldRecordsResult = await oldDbPool.query(
          `SELECT ${columns.join(', ')} FROM ${config.oldTable} ORDER BY ${config.idField}`
        );

        let inserted = 0;
        let skipped = 0;        // Insert missing records
        for (const record of oldRecordsResult.rows) {
          if (existingIds.has(record[config.idField])) {
            skipped++;
            continue;
          }

          try {
            const values = columns.map(col => record[col]);
            const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
            
            // Simple INSERT without ON CONFLICT since we already checked for existing IDs
            await pool.query(
              `INSERT INTO ${config.newTable} (${columns.join(', ')}) 
               VALUES (${placeholders})`,
              values
            );
            inserted++;
          } catch (insertError) {
            console.error(`❌ Error inserting record ${record[config.idField]} in ${tableKey}:`, insertError.message);
          }
        }

        results.push({
          table: tableKey,
          inserted,
          skipped,
          total: oldRecordsResult.rows.length
        });

        console.log(`✅ ${tableKey}: ${inserted} inserted, ${skipped} skipped`);
      } catch (error) {
        console.error(`❌ Error syncing ${tableKey}:`, error);
        results.push({
          table: tableKey,
          error: error.message,
          inserted: 0,
          skipped: 0
        });
      }
    }

    const duration = Date.now() - startTime;

    res.json({
      success: true,
      data: {
        results,
        duration,
        timestamp: new Date().toISOString()
      }
    });

    console.log(`✅ Database synchronization completed in ${duration}ms`);
  } catch (error) {
    console.error('💥 Error synchronizing databases:', error);
    res.status(500).json({
      success: false,
      error: 'Eroare la sincronizare: ' + error.message
    });
  }
});

// Test connection to old database
router.get('/sync/test-connection', async (req, res) => {
  try {
    console.log('🔍 Testing connection to old database (REDACTED)...');
    
    // Test basic connection
    const result = await oldDbPool.query('SELECT NOW() as time, current_database() as db, current_schema() as schema, version() as version');
    
    console.log('✅ Connection successful!');
    console.log('   Database:', result.rows[0].db);
    console.log('   Schema:', result.rows[0].schema);
    console.log('   Server time:', result.rows[0].time);
    
    // List all tables
    const tablesResult = await oldDbPool.query(`
      SELECT 
        table_name,
        (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name AND table_schema = 'public') as column_count,
        pg_size_pretty(pg_total_relation_size('"' || table_schema || '"."' || table_name || '"')) AS size
      FROM information_schema.tables t
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);
    
    // Get row counts for important tables
    const tableCounts = {};
    const importantTables = ['__person', '__institution', '__production', '__work', '__images'];
    
    for (const tableName of importantTables) {
      try {
        const countResult = await oldDbPool.query(`SELECT COUNT(*) as count FROM ${tableName}`);
        tableCounts[tableName] = parseInt(countResult.rows[0].count);
      } catch (err) {
        tableCounts[tableName] = `Error: ${err.message}`;
      }
    }
    
    res.json({
      success: true,
      data: {
        connected: true,
        database: result.rows[0].db,
        schema: result.rows[0].schema,
        serverTime: result.rows[0].time,
        postgresVersion: result.rows[0].version.split(',')[0],
        allTables: tablesResult.rows,
        tableCounts: tableCounts
      }
    });
    
    console.log('✅ Test connection completed successfully');
    console.log('   Table counts:', tableCounts);
    
  } catch (error) {
    console.error('❌ Error testing connection to old database:', error);
    console.error('   Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      hint: error.hint
    });
    
    res.status(500).json({
      success: false,
      error: 'Nu se poate conecta la baza veche: ' + error.message,
      details: {
        code: error.code,
        detail: error.detail
      }
    });
  }
});

module.exports = router;
