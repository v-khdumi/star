const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { Pool } = require('pg');
const config = require('../config');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const multer = require('multer');
const fieldMappings = require('../data/fieldMappings');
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
    });  } catch (error) {
    console.error('Error fetching data completeness:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch data completeness' });
  }
});

// ============= NOTIFICATIONS SYSTEM =============

// Ensure notifications table exists
const ensureNotificationsTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS admin_notifications (
        id SERIAL PRIMARY KEY,
        type VARCHAR(50) NOT NULL DEFAULT 'system',
        title VARCHAR(255) NOT NULL,
        message TEXT,
        status VARCHAR(20) DEFAULT 'unread',
        priority VARCHAR(20) DEFAULT 'info',
        related_entity_type VARCHAR(50),
        related_entity_id INTEGER,
        user_id INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        read_at TIMESTAMP,
        metadata JSONB
      )
    `);
  } catch (error) {
    console.error('Error creating notifications table:', error);
  }
};

// Ensure content_approvals table exists
const ensureContentApprovalsTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS content_approvals (
        id SERIAL PRIMARY KEY,
        entity_type VARCHAR(50) NOT NULL,
        entity_id INTEGER NOT NULL,
        action_type VARCHAR(50) NOT NULL DEFAULT 'create',
        submitted_by INTEGER NOT NULL,
        submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status VARCHAR(20) DEFAULT 'pending',
        reviewed_by INTEGER,
        reviewed_at TIMESTAMP,
        review_notes TEXT,
        changes_data JSONB,
        entity_title VARCHAR(255)
      )
    `);
  } catch (error) {
    console.error('Error creating content_approvals table:', error);
  }
};

// Initialize tables on startup
ensureNotificationsTable();
ensureContentApprovalsTable();

// Get notifications for admin panel (real data from DB)
router.get('/notifications', async (req, res) => {
  try {
    console.log('🔔 Admin notifications requested by user:', req.user?.email);
    
    const { status = 'all', limit = 50 } = req.query;
    
    // Build query based on status filter
    let whereClause = '';
    if (status !== 'all') {
      whereClause = `WHERE status = '${status}'`;
    }
    
    // Get notifications from multiple sources:
    // 1. User registrations
    // 2. System events (from admin_notifications table if exists)
    
    const notifications = [];
    
    // 1. Get recent user registrations as notifications
    const userNotificationsQuery = `
      SELECT 
        id,
        'user_registration' as type,
        CONCAT('Utilizator nou: ', first_name, ' ', last_name) as title,
        CONCAT('Email: ', email, ' | Rol: ', COALESCE(role, 'Editor')) as message,
        CASE WHEN status = 'pending' THEN 'unread' ELSE 'read' END as status,
        CASE 
          WHEN status = 'pending' THEN 'warning'
          WHEN status = 'active' THEN 'success'
          ELSE 'info'
        END as priority,
        created_at,
        NULL as read_at
      FROM users 
      WHERE role != 'Administrator'
      ORDER BY created_at DESC
      LIMIT 20
    `;
    
    try {
      const usersResult = await pool.query(userNotificationsQuery);
      notifications.push(...usersResult.rows.map((row, idx) => ({
        ...row,
        id: `user_${row.id}`,
        source: 'users'
      })));
    } catch (err) {
      console.log('Could not fetch user notifications:', err.message);
    }
    
    // 2. Get notifications from admin_notifications table
    try {
      const adminNotifQuery = `
        SELECT * FROM admin_notifications 
        ${whereClause}
        ORDER BY created_at DESC 
        LIMIT ${parseInt(limit)}
      `;
      const adminResult = await pool.query(adminNotifQuery);
      notifications.push(...adminResult.rows.map(row => ({
        ...row,
        source: 'admin_notifications'
      })));
    } catch (err) {
      console.log('Admin notifications table may not exist yet:', err.message);
    }
    
    // 3. Get vocabulary requests as notifications
    try {
      const vocabQuery = `
        SELECT 
          vr.id,
          'vocabulary_request' as type,
          CONCAT('Cerere vocabular: ', vr.requested_value) as title,
          CONCAT('Tip: ', vr.entity_type, ' / ', vr.request_type, ' - de la utilizator #', vr.user_id) as message,
          CASE WHEN vr.status = 'pending' THEN 'unread' ELSE 'read' END as status,
          'info' as priority,
          vr.created_at,
          CASE WHEN vr.status != 'pending' THEN vr.updated_at ELSE NULL END as read_at
        FROM vocabulary_requests vr
        WHERE vr.status = 'pending'
        ORDER BY vr.created_at DESC
        LIMIT 10
      `;
      const vocabResult = await pool.query(vocabQuery);
      notifications.push(...vocabResult.rows.map(row => ({
        ...row,
        id: `vocab_${row.id}`,
        source: 'vocabulary_requests'
      })));
    } catch (err) {
      console.log('Could not fetch vocabulary notifications:', err.message);
    }
    
    // Sort all notifications by date
    notifications.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    
    // Filter by status if needed
    let filteredNotifications = notifications;
    if (status !== 'all') {
      filteredNotifications = notifications.filter(n => n.status === status);
    }
    
    // Apply limit
    const limitedNotifications = filteredNotifications.slice(0, parseInt(limit));
    
    // Count unread
    const unreadCount = notifications.filter(n => n.status === 'unread').length;

    res.json({
      success: true,
      data: limitedNotifications,
      counts: {
        total: notifications.length,
        unread: unreadCount,
        read: notifications.length - unreadCount
      },
      meta: {
        total: filteredNotifications.length,
        unread: unreadCount
      }
    });
  } catch (error) {
    console.error('❌ Error fetching notifications:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch notifications',
      details: error.message 
    });
  }
});

// Mark notification as read
router.post('/notifications/:id/read', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Handle different notification sources
    if (id.startsWith('user_')) {
      // User registration notification - mark user as reviewed
      const userId = id.replace('user_', '');
      // We don't actually change anything for user notifications
      res.json({ success: true, message: 'Notification marked as read' });
    } else if (id.startsWith('vocab_')) {
      // Vocabulary request - handled separately
      res.json({ success: true, message: 'Vocabulary notification acknowledged' });
    } else {
      // Admin notification from table
      await pool.query(
        'UPDATE admin_notifications SET status = $1, read_at = NOW() WHERE id = $2',
        ['read', id]
      );
      res.json({ success: true, message: 'Notification marked as read' });
    }
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ success: false, error: 'Failed to mark as read' });
  }
});

// Mark all notifications as read
router.post('/notifications/mark-all-read', async (req, res) => {
  try {
    await pool.query(
      'UPDATE admin_notifications SET status = $1, read_at = NOW() WHERE status = $2',
      ['read', 'unread']
    );
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Error marking all as read:', error);
    res.status(500).json({ success: false, error: 'Failed to mark all as read' });
  }
});

// ============= VOCABULARY REQUESTS =============

// Get vocabulary requests for admin
router.get('/vocabulary-requests', async (req, res) => {
  console.log('📚 Fetching vocabulary requests for admin');
  
  const { status = 'all', page = 1, limit = 20 } = req.query;
  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 20;
  const offset = (pageNum - 1) * limitNum;
  
  // Ensure table exists
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS vocabulary_requests (
        id SERIAL PRIMARY KEY,
        entity_type VARCHAR(50) NOT NULL DEFAULT 'general',
        request_type VARCHAR(50) NOT NULL DEFAULT 'add',
        requested_value VARCHAR(255) NOT NULL,
        description TEXT,
        user_id INTEGER,
        status VARCHAR(20) DEFAULT 'pending',
        reviewed_by INTEGER,
        review_notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ vocabulary_requests table ensured');
  } catch (tableError) {
    console.log('⚠️ Could not create vocabulary_requests table:', tableError.message);
  }
  
  try {
    // Get total count
    let total = 0;
    try {
      const countQuery = status !== 'all' 
        ? 'SELECT COUNT(*) as total FROM vocabulary_requests WHERE status = $1'
        : 'SELECT COUNT(*) as total FROM vocabulary_requests';
      const countResult = await pool.query(countQuery, status !== 'all' ? [status] : []);
      total = parseInt(countResult.rows[0]?.total || 0);
      console.log(`📚 Total vocabulary requests: ${total}`);
    } catch (countError) {
      console.log('⚠️ Count query error:', countError.message);
    }
    
    // Get requests with user info
    let data = [];
    try {
      let query;
      let params;
      
      if (status !== 'all') {
        query = `
          SELECT 
            vr.*,
            u.email as user_email,
            u.first_name as user_first_name,
            u.last_name as user_last_name,
            reviewer.email as reviewer_email
          FROM vocabulary_requests vr
          LEFT JOIN __users u ON vr.user_id = u.id
          LEFT JOIN __users reviewer ON vr.reviewed_by = reviewer.id
          WHERE vr.status = $1
          ORDER BY 
            CASE WHEN vr.status = 'pending' THEN 0 ELSE 1 END,
            vr.created_at DESC
          LIMIT $2 OFFSET $3
        `;
        params = [status, limitNum, offset];
      } else {
        query = `
          SELECT 
            vr.*,
            u.email as user_email,
            u.first_name as user_first_name,
            u.last_name as user_last_name,
            reviewer.email as reviewer_email
          FROM vocabulary_requests vr
          LEFT JOIN __users u ON vr.user_id = u.id
          LEFT JOIN __users reviewer ON vr.reviewed_by = reviewer.id
          ORDER BY 
            CASE WHEN vr.status = 'pending' THEN 0 ELSE 1 END,
            vr.created_at DESC
          LIMIT $1 OFFSET $2
        `;
        params = [limitNum, offset];
      }
      
      const result = await pool.query(query, params);
      data = result.rows;
      console.log(`📚 Found ${data.length} vocabulary requests`);
    } catch (queryError) {
      console.error('❌ Query error:', queryError.message);
    }
    
    res.json({
      success: true,
      data: data,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    });
  } catch (error) {
    console.error('❌ Error fetching vocabulary requests:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch vocabulary requests',
      details: error.message 
    });
  }
});

// ============= VOCABULARY ITEMS (for VocabularyManagement page) =============

// Get vocabulary items (genres, types, categories, etc.)
router.get('/vocabulary-items', async (req, res) => {
  console.log('📖 Fetching vocabulary items for admin');
  
  const { page = 1, limit = 20, type = 'all' } = req.query;
  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 20;
  const offset = (pageNum - 1) * limitNum;
  
  try {
    // Get vocabulary items from multiple tables
    const vocabularyItems = [];
    
    // Get genres
    try {
      const genresResult = await pool.query(`
        SELECT id, name_ro as name, name_en, 'genre' as type, 'Genres' as category
        FROM __genre 
        ORDER BY name_ro
        LIMIT 100
      `);
      vocabularyItems.push(...genresResult.rows);
    } catch (e) {
      console.log('Could not fetch genres:', e.message);
    }
    
    // Get production types
    try {
      const typesResult = await pool.query(`
        SELECT id, name_ro as name, name_en, 'production_type' as type, 'Production Types' as category
        FROM __type 
        ORDER BY name_ro
        LIMIT 100
      `);
      vocabularyItems.push(...typesResult.rows);
    } catch (e) {
      console.log('Could not fetch types:', e.message);
    }
    
    // Get categories
    try {
      const categoriesResult = await pool.query(`
        SELECT id, name_ro as name, name_en, 'category' as type, 'Categories' as category
        FROM __category 
        ORDER BY name_ro
        LIMIT 100
      `);
      vocabularyItems.push(...categoriesResult.rows);
    } catch (e) {
      console.log('Could not fetch categories:', e.message);
    }
    
    // Get professions/roles
    try {
      const professionsResult = await pool.query(`
        SELECT id, name_ro as name, name_en, 'profession' as type, 'Professions' as category
        FROM __profession 
        ORDER BY name_ro
        LIMIT 100
      `);
      vocabularyItems.push(...professionsResult.rows);
    } catch (e) {
      console.log('Could not fetch professions:', e.message);
    }
    
    // Filter by type if specified
    let filteredItems = vocabularyItems;
    if (type !== 'all') {
      filteredItems = vocabularyItems.filter(item => item.type === type);
    }
    
    // Apply pagination
    const total = filteredItems.length;
    const paginatedItems = filteredItems.slice(offset, offset + limitNum);
    
    console.log(`📖 Found ${paginatedItems.length} vocabulary items (total: ${total})`);
    
    res.json({
      success: true,
      data: paginatedItems,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: total,
        totalPages: Math.ceil(total / limitNum) || 1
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

// ============= ADMIN CONFIG =============

// Get admin configuration
router.get('/config', async (req, res) => {
  console.log('⚙️ Fetching admin configuration');
  
  try {
    // Return default configuration
    res.json({
      success: true,
      data: {
        allowUserRegistration: true,
        requireEmailVerification: false,
        defaultUserRole: 'Editor',
        maxUploadSize: 10 * 1024 * 1024, // 10MB
        supportedImageFormats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
        features: {
          aiEnabled: true,
          blogEnabled: true,
          vocabularyManagement: true
        }
      }
    });
  } catch (error) {
    console.error('❌ Error fetching admin config:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch admin configuration' 
    });
  }
});

// ============= BLOG MANAGEMENT =============

// Ensure blog tables exist
async function ensureBlogTables() {
  try {
    // Create blog_categories if not exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS blog_categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        slug VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        color VARCHAR(20) DEFAULT '#3b82f6',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Create blog_posts if not exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS blog_posts (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        slug VARCHAR(255) UNIQUE NOT NULL,
        excerpt TEXT,
        content TEXT,
        featured_image VARCHAR(500),
        category_id INTEGER REFERENCES blog_categories(id),
        author_id INTEGER,
        status VARCHAR(20) DEFAULT 'draft',
        tags TEXT[],
        is_featured BOOLEAN DEFAULT false,
        view_count INTEGER DEFAULT 0,
        published_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Check if blog_posts table has id column (fix for tables created without id)
    const columnCheck = await pool.query(`
      SELECT column_name FROM information_schema.columns 
      WHERE table_name = 'blog_posts' AND column_name = 'id'
    `);
    
    if (columnCheck.rows.length === 0) {
      console.log('⚠️ blog_posts table missing id column, attempting to fix...');
      // Add id column if missing
      await pool.query(`ALTER TABLE blog_posts ADD COLUMN id SERIAL PRIMARY KEY`);
      console.log('✅ Added id column to blog_posts');
    }
    
    console.log('✅ Blog tables ensured');
  } catch (error) {
    console.log('⚠️ Could not create blog tables:', error.message);
  }
}

// Call on startup
ensureBlogTables();

// Diagnostic endpoint - check blog_posts table structure
router.get('/blog/diagnose', async (req, res) => {
  console.log('🔍 Diagnosing blog_posts table');
  
  try {
    // Check table columns
    const columnsResult = await pool.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns 
      WHERE table_name = 'blog_posts'
      ORDER BY ordinal_position
    `);
    
    // Get sample data
    const sampleResult = await pool.query(`SELECT * FROM blog_posts LIMIT 5`);
    
    res.json({
      success: true,
      columns: columnsResult.rows,
      sampleData: sampleResult.rows,
      sampleCount: sampleResult.rows.length
    });
  } catch (error) {
    console.error('❌ Error diagnosing blog_posts:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Repair blog_posts table - fix missing IDs
router.post('/blog/repair', async (req, res) => {
  console.log('🔧 Repairing blog_posts table');
  
  try {
    // Check if id column exists
    const columnCheck = await pool.query(`
      SELECT column_name, data_type, column_default
      FROM information_schema.columns 
      WHERE table_name = 'blog_posts' AND column_name = 'id'
    `);
    
    if (columnCheck.rows.length === 0) {
      // No id column - need to recreate table or add column
      console.log('⚠️ blog_posts table has no id column, attempting to add...');
      
      // First, backup existing data
      const existingPosts = await pool.query('SELECT * FROM blog_posts');
      console.log(`📦 Backing up ${existingPosts.rows.length} posts`);
      
      // Drop and recreate table
      await pool.query('DROP TABLE IF EXISTS blog_post_images');
      await pool.query('DROP TABLE IF EXISTS blog_posts');
      
      // Recreate with proper structure
      await pool.query(`
        CREATE TABLE blog_posts (
          id SERIAL PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          slug VARCHAR(255) UNIQUE NOT NULL,
          excerpt TEXT,
          content TEXT,
          featured_image VARCHAR(500),
          category_id INTEGER,
          author_id INTEGER,
          status VARCHAR(20) DEFAULT 'draft',
          tags TEXT[],
          is_featured BOOLEAN DEFAULT false,
          view_count INTEGER DEFAULT 0,
          published_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✅ Recreated blog_posts table with id column');
      
      // Restore data
      for (const post of existingPosts.rows) {
        await pool.query(`
          INSERT INTO blog_posts (title, slug, excerpt, content, featured_image, category_id, author_id, status, tags, is_featured, view_count, published_at, created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        `, [
          post.title, post.slug, post.excerpt, post.content, post.featured_image,
          post.category_id, post.author_id, post.status, post.tags, post.is_featured,
          post.view_count || 0, post.published_at, post.created_at, post.updated_at
        ]);
      }
      console.log(`✅ Restored ${existingPosts.rows.length} posts with new IDs`);
      
      return res.json({
        success: true,
        message: `Table recreated and ${existingPosts.rows.length} posts restored with new IDs`,
        action: 'recreated'
      });
    }
    
    // id column exists - check for posts with null id
    const nullIdPosts = await pool.query('SELECT COUNT(*) FROM blog_posts WHERE id IS NULL');
    const nullCount = parseInt(nullIdPosts.rows[0].count);
    
    if (nullCount > 0) {
      console.log(`⚠️ Found ${nullCount} posts with null ID`);
      
      // This shouldn't happen with SERIAL, but if it does, we need to fix it
      // Get max id and update null rows
      const maxIdResult = await pool.query('SELECT COALESCE(MAX(id), 0) as max_id FROM blog_posts WHERE id IS NOT NULL');
      let nextId = parseInt(maxIdResult.rows[0].max_id) + 1;
      
      const nullPosts = await pool.query('SELECT ctid FROM blog_posts WHERE id IS NULL');
      for (const post of nullPosts.rows) {
        await pool.query('UPDATE blog_posts SET id = $1 WHERE ctid = $2', [nextId, post.ctid]);
        nextId++;
      }
      
      return res.json({
        success: true,
        message: `Fixed ${nullCount} posts with null IDs`,
        action: 'fixed_null_ids'
      });
    }
    
    // Check if id column has proper serial/sequence
    const idColumnInfo = columnCheck.rows[0];
    console.log('📊 ID column info:', idColumnInfo);
    
    res.json({
      success: true,
      message: 'Table structure looks correct',
      columnInfo: idColumnInfo,
      action: 'no_action_needed'
    });
  } catch (error) {
    console.error('❌ Error repairing blog_posts:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all blog posts (admin)
router.get('/blog/posts', async (req, res) => {
  console.log('📜 Fetching blog posts for admin');
  
  const { page = 1, limit = 20, status = 'all', category, search } = req.query;
  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 20;
  const offset = (pageNum - 1) * limitNum;
  
  try {
    // Ensure tables exist
    await ensureBlogTables();
    
    // Build WHERE clause
    let whereConditions = [];
    let params = [];
    let paramCount = 0;
    
    if (status !== 'all') {
      paramCount++;
      whereConditions.push(`bp.status = $${paramCount}`);
      params.push(status);
    }
    
    if (category) {
      paramCount++;
      whereConditions.push(`bc.slug = $${paramCount}`);
      params.push(category);
    }
    
    if (search) {
      paramCount++;
      whereConditions.push(`(bp.title ILIKE $${paramCount} OR bp.excerpt ILIKE $${paramCount})`);
      params.push(`%${search}%`);
    }
    
    const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';
    
    // Get total count
    let total = 0;
    try {
      const countResult = await pool.query(
        `SELECT COUNT(*) as total FROM blog_posts bp 
         LEFT JOIN blog_categories bc ON bp.category_id = bc.id 
         ${whereClause}`,
        params
      );
      total = parseInt(countResult.rows[0]?.total || 0);
    } catch (countError) {
      console.log('Count error:', countError.message);
    }
    
    // Get posts with author and category info
    params.push(limitNum, offset);
    const query = `
      SELECT 
        bp.*,
        bc.name as category_name,
        bc.slug as category_slug,
        bc.color as category_color,
        COALESCE(u.first_name || ' ' || u.last_name, 'Unknown') as author_name,
        u.email as author_email
      FROM blog_posts bp
      LEFT JOIN blog_categories bc ON bp.category_id = bc.id
      LEFT JOIN __users u ON bp.author_id = u.id
      ${whereClause}
      ORDER BY bp.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;
    
    const result = await pool.query(query, params);
    console.log(`📜 Found ${result.rows.length} blog posts`);
    
    // Log post IDs for debugging
    if (result.rows.length > 0) {
      console.log('📜 Blog posts IDs:', result.rows.map(p => ({ id: p.id, title: p.title })));
    }
    
    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: total,
        totalPages: Math.ceil(total / limitNum) || 1
      }
    });
  } catch (error) {
    console.error('❌ Error fetching blog posts:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch blog posts',
      details: error.message 
    });
  }
});

// Get single blog post by ID (admin)
router.get('/blog/posts/:id', async (req, res) => {
  const { id } = req.params;
  console.log(`📜 Fetching blog post ${id}`);
  
  try {
    const query = `
      SELECT 
        bp.*,
        bc.name as category_name,
        bc.slug as category_slug,
        COALESCE(u.first_name || ' ' || u.last_name, 'Unknown') as author_name,
        u.email as author_email
      FROM blog_posts bp
      LEFT JOIN blog_categories bc ON bp.category_id = bc.id
      LEFT JOIN __users u ON bp.author_id = u.id
      WHERE bp.id = $1
    `;
    
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Blog post not found' });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Error fetching blog post:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch blog post' });
  }
});

// Create blog post (admin)
router.post('/blog/posts', async (req, res) => {
  console.log('📜 Creating new blog post');
  
  const { title, slug, excerpt, content, featured_image, category_id, tags, is_featured, status } = req.body;
  const authorId = req.user?.id || null;
  
  // Generate slug if not provided
  const postSlug = slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  
  try {
    const query = `
      INSERT INTO blog_posts (title, slug, excerpt, content, featured_image, category_id, author_id, tags, is_featured, status, published_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `;
    
    const publishedAt = status === 'published' ? new Date() : null;
    const result = await pool.query(query, [
      title, postSlug, excerpt, content, featured_image, category_id, authorId, tags || [], is_featured || false, status || 'draft', publishedAt
    ]);
    
    console.log(`✅ Blog post created: ${result.rows[0].id}`);
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('❌ Error creating blog post:', error);
    res.status(500).json({ success: false, error: 'Failed to create blog post', details: error.message });
  }
});

// Update blog post (admin)
router.put('/blog/posts/:id', async (req, res) => {
  const { id } = req.params;
  const { title, slug, excerpt, content, featured_image, category_id, tags, is_featured, status } = req.body;
  
  console.log(`📜 Updating blog post ${id}`);
  
  try {
    // Get current post to check if publishing for first time
    const currentPost = await pool.query('SELECT * FROM blog_posts WHERE id = $1', [id]);
    if (currentPost.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Blog post not found' });
    }
    
    const wasPublished = currentPost.rows[0].status === 'published';
    const isNowPublished = status === 'published';
    const publishedAt = (!wasPublished && isNowPublished) ? new Date() : currentPost.rows[0].published_at;
    
    const query = `
      UPDATE blog_posts 
      SET title = $1, slug = $2, excerpt = $3, content = $4, featured_image = $5, 
          category_id = $6, tags = $7, is_featured = $8, status = $9, 
          published_at = $10, updated_at = NOW()
      WHERE id = $11
      RETURNING *
    `;
    
    const result = await pool.query(query, [
      title, slug, excerpt, content, featured_image, category_id, tags || [], is_featured || false, status, publishedAt, id
    ]);
    
    console.log(`✅ Blog post updated: ${id}`);
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('❌ Error updating blog post:', error);
    res.status(500).json({ success: false, error: 'Failed to update blog post', details: error.message });
  }
});

// Delete blog post (admin)
router.delete('/blog/posts/:id', async (req, res) => {
  const { id } = req.params;
  console.log(`📜 Deleting blog post ${id}, type: ${typeof id}`);
  
  // Validate ID
  const postId = parseInt(id);
  if (isNaN(postId)) {
    console.error('❌ Invalid blog post ID:', id);
    return res.status(400).json({ success: false, error: 'Invalid post ID' });
  }
  
  try {
    // First, delete any related images (if table exists)
    try {
      await pool.query('DELETE FROM blog_post_images WHERE blog_post_id = $1', [postId]);
      console.log(`✅ Deleted related images for post ${postId}`);
    } catch (imgError) {
      // Table might not exist, that's OK
      console.log('Note: Could not delete blog_post_images (table may not exist):', imgError.message);
    }
    
    // Now delete the blog post
    const result = await pool.query('DELETE FROM blog_posts WHERE id = $1 RETURNING *', [postId]);
    
    if (result.rows.length === 0) {
      console.log(`⚠️ Blog post not found: ${postId}`);
      return res.status(404).json({ success: false, error: 'Blog post not found' });
    }
    
    console.log(`✅ Blog post deleted: ${postId}`, result.rows[0]);
    res.json({ success: true, message: 'Blog post deleted successfully' });
  } catch (error) {
    console.error('❌ Error deleting blog post:', error);
    console.error('❌ Error details:', error.message, error.code);
    res.status(500).json({ success: false, error: 'Failed to delete blog post', details: error.message });
  }
});

// Publish blog post
router.patch('/blog/posts/:id/publish', async (req, res) => {
  const { id } = req.params;
  console.log(`📜 Publishing blog post ${id}`);
  
  try {
    const result = await pool.query(
      `UPDATE blog_posts SET status = 'published', published_at = NOW(), updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Blog post not found' });
    }
    
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('❌ Error publishing blog post:', error);
    res.status(500).json({ success: false, error: 'Failed to publish blog post' });
  }
});

// Unpublish blog post
router.patch('/blog/posts/:id/unpublish', async (req, res) => {
  const { id } = req.params;
  console.log(`📜 Unpublishing blog post ${id}`);
  
  try {
    const result = await pool.query(
      `UPDATE blog_posts SET status = 'draft', updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Blog post not found' });
    }
    
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('❌ Error unpublishing blog post:', error);
    res.status(500).json({ success: false, error: 'Failed to unpublish blog post' });
  }
});

// Get blog categories (admin)
router.get('/blog/categories', async (req, res) => {
  console.log('📜 Fetching blog categories');
  
  try {
    const result = await pool.query('SELECT * FROM blog_categories ORDER BY name');
    res.json({ success: true, data: result.rows });
  } catch (error) {
    console.error('❌ Error fetching blog categories:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch categories' });
  }
});

// Approve vocabulary request
router.post('/vocabulary-requests/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const { review_notes } = req.body;
    const reviewerId = req.user?.id;
    
    // Update request status
    const updateQuery = `
      UPDATE vocabulary_requests 
      SET status = 'approved', 
          reviewed_by = $1, 
          review_notes = $2,
          updated_at = NOW()
      WHERE id = $3
      RETURNING *
    `;
    
    const result = await pool.query(updateQuery, [reviewerId, review_notes, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Request not found' });
    }
    
    const request = result.rows[0];
    
    // TODO: Add the approved value to the actual vocabulary table
    // This depends on the entity_type and request_type
    // For example, if it's a new genre for productions, add it to __genre table
    
    // Create notification for the user who made the request
    try {
      await pool.query(`
        INSERT INTO admin_notifications (type, title, message, user_id, priority)
        VALUES ($1, $2, $3, $4, $5)
      `, [
        'vocabulary_approved',
        'Cererea ta de vocabular a fost aprobată',
        `Valoarea "${request.requested_value}" a fost adăugată în sistem.`,
        request.user_id,
        'success'
      ]);
    } catch (notifError) {
      console.log('Could not create notification:', notifError.message);
    }
    
    res.json({ 
      success: true, 
      message: 'Vocabulary request approved',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error approving vocabulary request:', error);
    res.status(500).json({ success: false, error: 'Failed to approve request' });
  }
});

// Reject vocabulary request
router.post('/vocabulary-requests/:id/reject', async (req, res) => {
  try {
    const { id } = req.params;
    const { review_notes } = req.body;
    const reviewerId = req.user?.id;
    
    const updateQuery = `
      UPDATE vocabulary_requests 
      SET status = 'rejected', 
          reviewed_by = $1, 
          review_notes = $2,
          updated_at = NOW()
      WHERE id = $3
      RETURNING *
    `;
    
    const result = await pool.query(updateQuery, [reviewerId, review_notes, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Request not found' });
    }
    
    const request = result.rows[0];
    
    // Create notification for the user
    try {
      await pool.query(`
        INSERT INTO admin_notifications (type, title, message, user_id, priority)
        VALUES ($1, $2, $3, $4, $5)
      `, [
        'vocabulary_rejected',
        'Cererea ta de vocabular a fost respinsă',
        `Valoarea "${request.requested_value}" nu a fost aprobată. ${review_notes ? 'Motiv: ' + review_notes : ''}`,
        request.user_id,
        'warning'
      ]);
    } catch (notifError) {
      console.log('Could not create notification:', notifError.message);
    }
    
    res.json({ 
      success: true, 
      message: 'Vocabulary request rejected',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error rejecting vocabulary request:', error);
    res.status(500).json({ success: false, error: 'Failed to reject request' });
  }
});

// ============= CONTENT APPROVALS =============

// Get content approvals for admin
router.get('/content-approvals', async (req, res) => {
  try {
    console.log('📝 Fetching content approvals for admin');
    
    const { status = 'all', page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    
    // Build query
    let whereClause = '';
    if (status !== 'all') {
      whereClause = `WHERE ca.status = '${status}'`;
    }
    
    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM content_approvals ca ${whereClause}`;
    let total = 0;
    try {
      const countResult = await pool.query(countQuery);
      total = parseInt(countResult.rows[0].total);
    } catch (err) {
      console.log('Content approvals table may not exist yet');
    }
    
    // Get approvals with user info
    const query = `
      SELECT 
        ca.*,
        u.email as submitter_email,
        u.first_name as submitter_first_name,
        u.last_name as submitter_last_name,
        reviewer.email as reviewer_email
      FROM content_approvals ca
      LEFT JOIN __users u ON ca.submitted_by = u.id
      LEFT JOIN __users reviewer ON ca.reviewed_by = reviewer.id
      ${whereClause}
      ORDER BY 
        CASE WHEN ca.status = 'pending' THEN 0 ELSE 1 END,
        ca.submitted_at DESC
      LIMIT ${parseInt(limit)} OFFSET ${offset}
    `;
    
    let data = [];
    try {
      const result = await pool.query(query);
      data = result.rows;
    } catch (err) {
      console.log('Could not fetch content approvals:', err.message);
    }
    
    res.json({
      success: true,
      data: data,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching content approvals:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch content approvals',
      details: error.message 
    });
  }
});

// Approve content
router.post('/content-approvals/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const { review_notes } = req.body;
    const reviewerId = req.user?.id;
    
    const updateQuery = `
      UPDATE content_approvals 
      SET status = 'approved', 
          reviewed_by = $1, 
          review_notes = $2,
          reviewed_at = NOW()
      WHERE id = $3
      RETURNING *
    `;
    
    const result = await pool.query(updateQuery, [reviewerId, review_notes, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Content not found' });
    }
    
    const approval = result.rows[0];
    
    // Create notification for the submitter
    try {
      await pool.query(`
        INSERT INTO admin_notifications (type, title, message, user_id, priority)
        VALUES ($1, $2, $3, $4, $5)
      `, [
        'content_approved',
        'Conținutul tău a fost aprobat',
        `${approval.entity_type}: "${approval.entity_title || 'Fără titlu'}" a fost publicat.`,
        approval.submitted_by,
        'success'
      ]);
    } catch (notifError) {
      console.log('Could not create notification:', notifError.message);
    }
    
    res.json({ 
      success: true, 
      message: 'Content approved',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error approving content:', error);
    res.status(500).json({ success: false, error: 'Failed to approve content' });
  }
});

// Reject content
router.post('/content-approvals/:id/reject', async (req, res) => {
  try {
    const { id } = req.params;
    const { review_notes } = req.body;
    const reviewerId = req.user?.id;
    
    const updateQuery = `
      UPDATE content_approvals 
      SET status = 'rejected', 
          reviewed_by = $1, 
          review_notes = $2,
          reviewed_at = NOW()
      WHERE id = $3
      RETURNING *
    `;
    
    const result = await pool.query(updateQuery, [reviewerId, review_notes, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Content not found' });
    }
    
    const approval = result.rows[0];
    
    // Create notification for the submitter
    try {
      await pool.query(`
        INSERT INTO admin_notifications (type, title, message, user_id, priority)
        VALUES ($1, $2, $3, $4, $5)
      `, [
        'content_rejected',
        'Conținutul tău a fost respins',
        `${approval.entity_type}: "${approval.entity_title || 'Fără titlu'}" necesită modificări. ${review_notes ? 'Motiv: ' + review_notes : ''}`,
        approval.submitted_by,
        'warning'
      ]);
    } catch (notifError) {
      console.log('Could not create notification:', notifError.message);
    }
    
    res.json({ 
      success: true, 
      message: 'Content rejected',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error rejecting content:', error);
    res.status(500).json({ success: false, error: 'Failed to reject content' });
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
    
    console.log(`🔒 Password reset requested for user ID: ${userId} by admin: ${req.user?.email}`);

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
    console.log('📋 Creating registration link with data:', req.body);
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
    console.log('🏢 Setting institution to:', institution_id);
    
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
    console.log('🏢 Institution found:', institution);
    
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
    
    console.log(`📋 Updating content for ${type} ${entityId}, field: ${field}, content length: ${content?.length || 0}`);
    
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
    
    console.log(`📋 Getting form fields for ${entityType} (management=${management})`);
    
    // Always fetch from database first
    let query = `
      SELECT id, entity_type, field_id, label, field_type, required, 
             editable, custom, options, display_order, is_active, 
             created_at, updated_at
      FROM form_fields
      WHERE entity_type = $1
    `;
    
    // If not management mode, only return active fields
    if (management !== 'true') {
      query += ' AND is_active = true';
    }
    
    query += ' ORDER BY display_order, id';
    
    const result = await pool.query(query, [entityType]);
    
    if (result.rows.length > 0) {
      console.log(`✅ Found ${result.rows.length} form fields from database for ${entityType}`);
      return res.json({
        success: true,
        data: result.rows,
        source: 'database'
      });
    }
    
    // Fallback to fieldMappings if no fields in database
    console.log(`📋 No fields in database, falling back to fieldMappings for ${entityType}`);
    
    const entityMappings = fieldMappings[entityType];
    
    if (!entityMappings) {
      return res.status(400).json({
        success: false,
        error: `Unknown entity type: ${entityType}. Available types: ${Object.keys(fieldMappings).join(', ')}`
      });
    }
    
    // Transform the mappings into the format expected by the frontend
    const formFields = Object.entries(entityMappings).map(([label, fieldId], index) => {
      let fieldType = 'text';
      const lowerLabel = label.toLowerCase();
      
      if (lowerLabel.includes('date') || lowerLabel.includes('data')) {
        fieldType = 'date';
      } else if (lowerLabel.includes('year') || lowerLabel.includes('an')) {
        fieldType = 'number';
      } else if (lowerLabel.includes('notes') || lowerLabel.includes('description') || 
                 lowerLabel.includes('observatii') || lowerLabel.includes('descriere')) {
        fieldType = 'textarea';
      } else if (lowerLabel.includes('email')) {
        fieldType = 'email';
      } else if (lowerLabel.includes('url') || lowerLabel.includes('link')) {
        fieldType = 'url';
      }
      
      return {
        id: null, // No database ID for fallback fields
        field_id: fieldId,
        entity_type: entityType,
        label: label,
        field_type: fieldType,
        required: false,
        editable: true,
        custom: false,
        options: null,
        display_order: index + 1,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      };
    });
    
    console.log(`✅ Found ${formFields.length} form fields from fieldMappings for ${entityType}`);
    
    res.json({
      success: true,
      data: formFields,
      source: 'fieldMappings'
    });
  } catch (error) {
    console.error('Error getting form fields:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack
    });
    res.status(500).json({
      success: false,
      error: 'Failed to get form fields',
      details: error.message
    });
  }
});

// Get REAL database schema columns for an entity table
router.get('/form-fields/:entityType/schema', async (req, res) => {
  try {
    const { entityType } = req.params;
    
    console.log(`📊 Getting real database schema for ${entityType}`);
    
    // Map entity type to actual table name
    const tableMapping = {
      'person': '__person',
      'work': '__work',
      'production': '__production',
      'institution': '__institution'
    };
    
    const tableName = tableMapping[entityType];
    
    if (!tableName) {
      return res.status(400).json({
        success: false,
        error: `Unknown entity type: ${entityType}`
      });
    }
    
    // Query information_schema to get actual table columns
    const query = `
      SELECT 
        column_name,
        data_type,
        is_nullable,
        column_default,
        character_maximum_length,
        numeric_precision,
        numeric_scale,
        udt_name,
        ordinal_position
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = $1
      ORDER BY ordinal_position ASC
    `;
    
    const result = await pool.query(query, [tableName]);
    
    console.log(`✅ Found ${result.rows.length} real columns in ${tableName}`);
    
    // Transform the data to a more friendly format
    const columns = result.rows.map(col => ({
      columnName: col.column_name,
      dataType: col.data_type,
      isNullable: col.is_nullable === 'YES',
      defaultValue: col.column_default,
      maxLength: col.character_maximum_length,
      numericPrecision: col.numeric_precision,
      numericScale: col.numeric_scale,
      udtName: col.udt_name,
      position: col.ordinal_position
    }));
    
    res.json({
      success: true,
      tableName: tableName,
      entityType: entityType,
      data: columns
    });
  } catch (error) {
    console.error('❌ Error getting database schema:', error);
    res.status(500).json({
      success: false,
      error: error.message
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

// ============= FIELD MAPPINGS ENDPOINT =============

/**
 * Get field mappings for entity types
 * Returns a mapping of form field labels to database column names
 * 
 * GET /api/admin/form-fields/:entityType/mappings
 * 
 * Supports: person, work, production, institution
 */
router.get('/form-fields/:entityType/mappings', async (req, res) => {
  try {
    const { entityType } = req.params;
    
    console.log(`📋 Fetching field mappings for entity type: ${entityType}`);
    
    // Import field mappings
    const fieldMappings = require('../data/fieldMappings');
    
    // Validate entity type
    const validEntityTypes = ['person', 'work', 'production', 'institution'];
    if (!validEntityTypes.includes(entityType)) {
      return res.status(400).json({
        success: false,
        error: `Invalid entity type. Must be one of: ${validEntityTypes.join(', ')}`
      });
    }
    
    // Get mappings for the requested entity type
    const mappings = fieldMappings[entityType];
    
    if (!mappings) {
      return res.status(404).json({
        success: false,
        error: `No mappings found for entity type: ${entityType}`
      });
    }
    
    // Transform object into array of mapping objects for easier frontend display
    const mappingsArray = Object.entries(mappings).map(([label, columnName]) => ({
      fieldLabel: label,
      databaseColumn: columnName,
      entityType: entityType
    }));
    
    console.log(`✅ Returning ${mappingsArray.length} field mappings for ${entityType}`);
    
    res.json({
      success: true,
      entityType: entityType,
      totalFields: mappingsArray.length,
      mappings: mappingsArray,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ Error fetching field mappings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch field mappings',
      details: error.message
    });
  }
});

// ============================================================================
// DATABASE SYNCHRONIZATION ENDPOINTS
// Sincronizează date din REDACTED (baza veche) către REDACTED_v2 (baza nouă)
// ============================================================================

// Import tunnel information from database config (where the tunnel is actually created)
const { getTunnelPort, isTunnelActive } = require('../config/database');

/**
 * 🔍 Analizează diferențele dintre cele două baze de date
 * GET /api/admin/sync/analyze
 */
router.get('/sync/analyze', async (req, res) => {
  console.log('Analyzing database differences...');
  
  let oldDbClient = null;
  let newDbClient = null;
  
  try {
    // Configurare conexiune la baza veche (REDACTED)
    const { Pool: OldPool } = require('pg');
    let oldPoolConfig;
    
    // Verifica daca folosim SSH tunnel sau conexiune directa
    if (isTunnelActive()) {
      const tunnelPort = getTunnelPort();
      console.log(`Using SSH tunnel on localhost:${tunnelPort}`);
      oldPoolConfig = {
        host: 'localhost',
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: 'REDACTED',
        port: tunnelPort,
        ssl: false
      };
    } else {
      // Conexiune directa (pentru productie unde DB ruleaza local)
      const dbHost = process.env.DB_HOST || 'localhost';
      const dbPort = parseInt(process.env.DB_PORT) || 5432;
      console.log(`Using direct connection to ${dbHost}:${dbPort}`);
      oldPoolConfig = {
        host: dbHost,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: 'REDACTED',
        port: dbPort,
        ssl: false
      };
    }
    
    const oldPool = new OldPool(oldPoolConfig);
    oldDbClient = await oldPool.connect();
    newDbClient = await pool.connect();
    
    console.log('Connected to both databases');
    
    // 🔍 First, discover what tables exist in the old database
    console.log('🔍 Discovering tables in old database...');
    const oldTablesResult = await oldDbClient.query(`
      SELECT table_name, table_schema
      FROM information_schema.tables 
      WHERE table_schema IN ('public', 'postgis') AND table_type = 'BASE TABLE'
      ORDER BY table_schema, table_name
    `);
    const oldTablesList = oldTablesResult.rows.map(r => {
      // Use fully qualified name if in postgis schema
      return r.table_schema === 'postgis' ? `${r.table_schema}.${r.table_name}` : r.table_name;
    });
    console.log(`📋 Found ${oldTablesList.length} tables in old database:`, oldTablesList);    // Helper function to find table name with various patterns
    const findOldTable = (keyword) => {
      const patterns = [
        `postgis.__${keyword}`,    // schema qualified first: "postgis.__person"
        `public.__${keyword}`,     // public schema: "public.__person"
        keyword,                    // exact match: "person"
        `_${keyword}`,             // single underscore: "_person"
        `__${keyword}`,            // double underscore: "__person"
        `${keyword}s`,             // plural: "persons"
        `_${keyword}s`,            // single underscore plural: "_persons"
      ];
      
      // First, try exact matches (including schema-qualified)
      for (const pattern of patterns) {
        if (oldTablesList.includes(pattern)) {
          console.log(`  ✅ Found exact match for ${keyword}: ${pattern}`);
          return pattern;
        }
      }
      
      // Then try partial match on table name only (not full qualified name)
      const partial = oldTablesList.find(t => {
        const tableName = t.includes('.') ? t.split('.')[1] : t;
        return tableName.toLowerCase().includes(keyword.toLowerCase());
      });
      
      if (partial) {
        console.log(`  ⚠️ Found partial match for ${keyword}: ${partial}`);
        return partial;
      }
      
      console.log(`  ❌ No table found for ${keyword}`);
      return null;
    };
    
    // Dynamically build tables config based on what exists
    const tables = {};
    
    const personTable = findOldTable('person');
    if (personTable) {
      tables.persons = {
        oldTable: personTable,
        newTable: '__person',
        idField: 'id',
        displayFields: ['first_name', 'last_name', 'name']
      };
    }
    
    const institutionTable = findOldTable('institution');
    if (institutionTable) {
      tables.institutions = {
        oldTable: institutionTable,
        newTable: '__institution',
        idField: 'id',
        displayFields: ['name', 'code']
      };
    }
    
    const productionTable = findOldTable('production');
    if (productionTable) {
      tables.productions = {
        oldTable: productionTable,
        newTable: '__production',
        idField: 'id',
        displayFields: ['title', 'title_ro', 'title_en']
      };
    }
    
    const workTable = findOldTable('work');
    if (workTable) {
      tables.works = {
        oldTable: workTable,
        newTable: '__work',
        idField: 'id',
        displayFields: ['name', 'name_ro', 'name_en']
      };
    }
    
    if (Object.keys(tables).length === 0) {
      throw new Error(`No matching tables found in old database. Available tables: ${oldTablesList.slice(0, 20).join(', ')}`);
    }
    
    console.log(`✅ Will analyze ${Object.keys(tables).length} table pairs`);
    
    const analysis = { tables: {} };
      for (const [key, config] of Object.entries(tables)) {
      console.log(`\n📊 Analyzing ${key}...`);
        try {
        // 🔍 Check which display fields actually exist in old table
        // Extract schema and table name from fully qualified name (e.g., "postgis.__person")
        const [tableSchema, tableName] = config.oldTable.includes('.') 
          ? config.oldTable.split('.') 
          : ['public', config.oldTable];
        
        const columnsResult = await oldDbClient.query(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_schema = $1 AND table_name = $2
        `, [tableSchema, tableName]);
        
        const availableColumns = columnsResult.rows.map(r => r.column_name);
        const validDisplayFields = config.displayFields.filter(f => availableColumns.includes(f));
        
        if (validDisplayFields.length === 0) {
          console.log(`  ⚠️ No valid display fields found for ${key}, using only ID`);
          validDisplayFields.push(config.idField);
        }
          console.log(`  📋 Using display fields: ${validDisplayFields.join(', ')}`);
        
        // Helper function to build table reference (handles schema.table format)
        const buildTableRef = (tableName) => {
          if (tableName.includes('.')) {
            const [schema, table] = tableName.split('.');
            return `"${schema}"."${table}"`;
          }
          return `"${tableName}"`;
        };
        
        const oldTableRef = buildTableRef(config.oldTable);
        const newTableRef = buildTableRef(config.newTable);
          // Count în baza veche
        const oldCount = await oldDbClient.query(
          `SELECT COUNT(*) as count FROM ${oldTableRef}`
        );
        
        // Count în baza nouă
        const newCount = await newDbClient.query(
          `SELECT COUNT(*) as count FROM ${newTableRef}`
        );
        
        // Găsește ID-urile care lipsesc în baza nouă
        // Fetch IDs from old database
        const oldIdsQuery = `
          SELECT "${config.idField}"${validDisplayFields.length > 0 ? ', ' + validDisplayFields.map(f => `"${f}"`).join(', ') : ''}
          FROM ${oldTableRef}
          ORDER BY "${config.idField}"
        `;        const oldIdsResult = await oldDbClient.query(oldIdsQuery);
        
        // Fetch IDs from new database (with display fields for extra records)
        const newIdsQuery = `
          SELECT "${config.idField}"${validDisplayFields.length > 0 ? ', ' + validDisplayFields.map(f => `"${f}"`).join(', ') : ''}
          FROM ${newTableRef}
        `;
        const newIdsResult = await newDbClient.query(newIdsQuery);
        
        // Create a Set of new IDs for fast lookup
        const newIds = new Set(newIdsResult.rows.map(r => r[config.idField]));          // Find missing records (in old but not in new) - NO LIMIT
        const missingRecords = oldIdsResult.rows.filter(r => !newIds.has(r[config.idField]));
        
        // Find extra records (in new but not in old)
        const oldIds = new Set(oldIdsResult.rows.map(r => r[config.idField]));
        const extraRecordsRaw = newIdsResult.rows.filter(r => !oldIds.has(r[config.idField]));
        
        // 🔍 Filter out records where ID is null or all display fields are null
        const extraRecords = extraRecordsRaw.filter(r => {
          if (!r[config.idField]) return false;
          const hasAnyData = validDisplayFields.some(field => r[field] != null && r[field] !== '');
          return hasAnyData;
        });
          console.log(`  Found ${extraRecordsRaw.length} raw extra records, ${extraRecords.length} valid after filtering`);
        
        analysis.tables[key] = {
          oldDb: parseInt(oldCount.rows[0].count),
          newDb: parseInt(newCount.rows[0].count),
          missing: missingRecords.length,
          missingItems: missingRecords.slice(0, 500).map(row => ({
            id: row[config.idField],
            ...validDisplayFields.reduce((acc, field) => {
              acc[field] = row[field];
              return acc;
            }, {})
          })),
          extra: extraRecords.length,
          extraItems: extraRecords.slice(0, 500).map(row => ({
            id: row[config.idField],
            ...validDisplayFields.reduce((acc, field) => {
              acc[field] = row[field];
              return acc;
            }, {})
          })),
          oldTableName: config.oldTable,
          newTableName: config.newTable
        };
        
        console.log(`  Old DB: ${analysis.tables[key].oldDb}, New DB: ${analysis.tables[key].newDb}`);
        console.log(`  Missing: ${analysis.tables[key].missing}, Extra: ${analysis.tables[key].extra}`);
        
      } catch (error) {
        console.error(`  ❌ Error analyzing ${key}:`, error.message);
        analysis.tables[key] = {
          error: error.message,
          oldDb: 0,
          newDb: 0,
          missing: 0,
          missingItems: [],
          extra: 0,
          extraItems: []
        };
      }
    }
      // Release connections
    oldDbClient.release();
    newDbClient.release();
    await oldPool.end();
    
    res.json({
      success: true,
      data: {
        ...analysis,
        timestamp: new Date().toISOString()
      }
    });
    
  } catch (error) {
    console.error('❌ Error analyzing differences:', error);
    
    if (oldDbClient) oldDbClient.release();
    if (newDbClient) newDbClient.release();
    
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============= DATABASE SYNC EXECUTE ENDPOINT =============
/**
 * POST /api/admin/sync/execute
 * Execute synchronization - copy missing records from old database to new database
 */
router.post('/sync/execute', async (req, res) => {
  const { tables } = req.body;
  
  console.log('🔄 Starting database synchronization for tables:', tables);
  
  if (!tables || !Array.isArray(tables) || tables.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'No tables specified for synchronization'
    });
  }
  
  let oldDbClient = null;
  let newDbClient = null;
  let oldPool = null;
  
  const results = {
    synced: {},
    errors: {}
  };
    try {
    // Import tunnel info from database config
    const { getTunnelPort, isTunnelActive } = require('../config/database');
    
    // Determine connection settings - use SSH tunnel if active
    const tunnelPort = getTunnelPort();
    const useTunnel = isTunnelActive();
    
    console.log(`🔐 SSH Tunnel active: ${useTunnel}, port: ${tunnelPort}`);
    
    // Create a temporary pool for the OLD database (REDACTED)
    // Use the same tunnel connection as the main pool, but different database name
    const oldDbConfig = {
      host: useTunnel ? '127.0.0.1' : (process.env.OLD_DB_HOST || process.env.DB_HOST),
      port: useTunnel ? tunnelPort : parseInt(process.env.OLD_DB_PORT || process.env.DB_PORT || '5432'),
      database: process.env.OLD_DB_NAME || 'REDACTED', // Old database name
      user: process.env.OLD_DB_USER || process.env.DB_USER,
      password: process.env.OLD_DB_PASSWORD || process.env.DB_PASSWORD,
      ssl: false, // No SSL needed through tunnel
      connectionTimeoutMillis: 30000,
      idleTimeoutMillis: 30000,
      max: 5
    };
    
    console.log(`📦 Connecting to OLD database: ${oldDbConfig.database} at ${oldDbConfig.host}:${oldDbConfig.port}`);
    
    oldPool = new Pool(oldDbConfig);
    oldDbClient = await oldPool.connect();
    console.log('✅ Connected to OLD database');
    
    newDbClient = await pool.connect();
    console.log('✅ Connected to NEW database');
    
    // Table configuration - OLD database uses 'postgis' schema, NEW uses 'public'
    const tableConfig = {
      persons: {
        oldTable: 'postgis.__person',
        newTable: 'public.__person',
        idField: 'id'
      },
      institutions: {
        oldTable: 'postgis.__institution',
        newTable: 'public.__institution',
        idField: 'id'
      },
      productions: {
        oldTable: 'postgis.__production',
        newTable: 'public.__production',
        idField: 'id'
      },
      works: {
        oldTable: 'postgis.__work',
        newTable: 'public.__work',
        idField: 'id'
      }
    };
    
    for (const tableName of tables) {
      const config = tableConfig[tableName];
      
      if (!config) {
        console.log(`⚠️ Unknown table: ${tableName}`);
        results.errors[tableName] = `Unknown table: ${tableName}`;
        continue;
      }
      
      console.log(`\n📋 Synchronizing ${tableName}...`);
      
      try {
        // Parse schema and table name from oldTable (format: schema.table)
        const oldTableParts = config.oldTable.split('.');
        const oldSchema = oldTableParts.length > 1 ? oldTableParts[0] : 'public';
        const oldTableName = oldTableParts.length > 1 ? oldTableParts[1] : oldTableParts[0];
        
        // Get column names from the old table
        const columnsResult = await oldDbClient.query(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_schema = $1 AND table_name = $2
          ORDER BY ordinal_position
        `, [oldSchema, oldTableName]);
        
        const columns = columnsResult.rows.map(r => r.column_name);
        console.log(`  Found ${columns.length} columns in ${config.oldTable}`);
        
        if (columns.length === 0) {
          console.error(`  ❌ No columns found for ${config.oldTable} - table may not exist`);
          results.errors[tableName] = `Table ${config.oldTable} not found or has no columns`;
          continue;
        }
        
        // Get IDs that exist in old but not in new
        const oldIdsResult = await oldDbClient.query(
          `SELECT "${config.idField}" FROM ${config.oldTable}`
        );
        const newIdsResult = await newDbClient.query(
          `SELECT "${config.idField}" FROM ${config.newTable}`
        );
        
        const newIds = new Set(newIdsResult.rows.map(r => r[config.idField]));
        const missingIds = oldIdsResult.rows
          .map(r => r[config.idField])
          .filter(id => !newIds.has(id));
        
        console.log(`  Found ${missingIds.length} missing records to sync`);
        
        if (missingIds.length === 0) {
          results.synced[tableName] = { count: 0, message: 'No missing records' };
          continue;
        }
        
        // Get columns from new table to only insert common columns (do this once before batches)
        const newTableParts = config.newTable.split('.');
        const newSchema = newTableParts.length > 1 ? newTableParts[0] : 'public';
        const newTableName = newTableParts.length > 1 ? newTableParts[1] : newTableParts[0];
        
        const newColumnsResult = await newDbClient.query(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_schema = $1 AND table_name = $2
        `, [newSchema, newTableName]);
        const newColumns = new Set(newColumnsResult.rows.map(r => r.column_name));
        console.log(`  New table has ${newColumns.size} columns`);
        
        // Check if constraint exists on the id column (do this once before batches)
        const constraintCheck = await newDbClient.query(`
          SELECT COUNT(*) as cnt FROM information_schema.table_constraints tc
          JOIN information_schema.constraint_column_usage ccu 
            ON tc.constraint_name = ccu.constraint_name
          WHERE tc.table_schema = $1 
            AND tc.table_name = $2 
            AND ccu.column_name = $3
            AND tc.constraint_type IN ('PRIMARY KEY', 'UNIQUE')
        `, [newSchema, newTableName, config.idField]);
        const hasConstraint = parseInt(constraintCheck.rows[0].cnt) > 0;
        console.log(`  Table has ${hasConstraint ? 'UNIQUE/PK' : 'NO'} constraint on ${config.idField}`);
        
        // Copy missing records in batches
        const batchSize = 100;
        let totalSynced = 0;
        
        for (let i = 0; i < missingIds.length; i += batchSize) {
          const batchIds = missingIds.slice(i, i + batchSize);
          
          // Fetch records from old database
          const placeholders = batchIds.map((_, idx) => `$${idx + 1}`).join(', ');
          const oldRecordsResult = await oldDbClient.query(
            `SELECT * FROM ${config.oldTable} WHERE "${config.idField}" IN (${placeholders})`,
            batchIds
          );
          
          // Insert into new database
          for (const record of oldRecordsResult.rows) {
            try {
              // Only include columns that exist in both tables
              const cols = Object.keys(record).filter(c => newColumns.has(c));
              const vals = cols.map(c => record[c]);
              const colNames = cols.map(c => `"${c}"`).join(', ');
              const valPlaceholders = cols.map((_, idx) => `$${idx + 1}`).join(', ');
              
              if (hasConstraint) {
                // Use ON CONFLICT if constraint exists
                await newDbClient.query(
                  `INSERT INTO ${config.newTable} (${colNames}) VALUES (${valPlaceholders})
                   ON CONFLICT ("${config.idField}") DO NOTHING`,
                  vals
                );
              } else {
                // Simple INSERT without ON CONFLICT - we already know these IDs don't exist
                await newDbClient.query(
                  `INSERT INTO ${config.newTable} (${colNames}) VALUES (${valPlaceholders})`,
                  vals
                );
              }
              totalSynced++;
            } catch (insertError) {
              console.error(`    ❌ Error inserting record ${record[config.idField]}:`, insertError.message);
            }
          }
          
          console.log(`  Synced batch ${Math.floor(i/batchSize) + 1}: ${totalSynced} records so far`);
        }
        
        results.synced[tableName] = {
          count: totalSynced,
          message: `Successfully synced ${totalSynced} records`
        };
        console.log(`  ✅ Finished syncing ${tableName}: ${totalSynced} records`);
        
      } catch (tableError) {
        console.error(`  ❌ Error syncing ${tableName}:`, tableError.message);
        results.errors[tableName] = tableError.message;
      }
    }
    
    // Release connections
    if (oldDbClient) oldDbClient.release();
    if (newDbClient) newDbClient.release();
    if (oldPool) await oldPool.end();
    
    res.json({
      success: true,
      data: results,
      message: `Synchronization completed for ${tables.length} table(s)`
    });
    
  } catch (error) {
    console.error('❌ Error executing sync:', error);
    
    if (oldDbClient) oldDbClient.release();
    if (newDbClient) newDbClient.release();
    if (oldPool) {
      try { await oldPool.end(); } catch (e) { /* ignore */ }
    }
    
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============= DATABASE SYNC - DELETE EXTRA RECORDS =============
/**
 * POST /api/admin/sync/delete-extra
 * Delete records from REDACTED_v2 that don't exist in REDACTED (old database)
 * This ensures 1:1 parity between databases
 */
router.post('/sync/delete-extra', async (req, res) => {
  const { tables } = req.body;
  
  console.log('🗑️ Starting deletion of extra records for tables:', tables);
  
  if (!tables || !Array.isArray(tables) || tables.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'No tables specified'
    });
  }
  
  let oldDbClient = null;
  let newDbClient = null;
  let oldPool = null;
  
  const results = {};
  
  try {
    const { getTunnelPort, isTunnelActive } = require('../config/database');
    const tunnelPort = getTunnelPort();
    const useTunnel = isTunnelActive();
    
    const oldDbConfig = {
      host: useTunnel ? '127.0.0.1' : (process.env.OLD_DB_HOST || process.env.DB_HOST),
      port: useTunnel ? tunnelPort : parseInt(process.env.OLD_DB_PORT || process.env.DB_PORT || '5432'),
      database: process.env.OLD_DB_NAME || 'REDACTED',
      user: process.env.OLD_DB_USER || process.env.DB_USER,
      password: process.env.OLD_DB_PASSWORD || process.env.DB_PASSWORD,
      ssl: false,
      connectionTimeoutMillis: 30000,
      max: 5
    };
    
    oldPool = new Pool(oldDbConfig);
    oldDbClient = await oldPool.connect();
    newDbClient = await pool.connect();
    
    const tableConfig = {
      persons: { oldTable: 'postgis.__person', newTable: 'public.__person', idField: 'id' },
      institutions: { oldTable: 'postgis.__institution', newTable: 'public.__institution', idField: 'id' },
      productions: { oldTable: 'postgis.__production', newTable: 'public.__production', idField: 'id' },
      works: { oldTable: 'postgis.__work', newTable: 'public.__work', idField: 'id' }
    };
    
    for (const tableName of tables) {
      const config = tableConfig[tableName];
      if (!config) {
        results[tableName] = { deleted: 0, error: `Unknown table: ${tableName}` };
        continue;
      }
      
      try {
        // Get IDs from old database
        const oldIdsResult = await oldDbClient.query(
          `SELECT "${config.idField}" FROM ${config.oldTable}`
        );
        const oldIds = new Set(oldIdsResult.rows.map(r => r[config.idField]));
        
        // Get IDs from new database
        const newIdsResult = await newDbClient.query(
          `SELECT "${config.idField}" FROM ${config.newTable}`
        );
        
        // Find extra IDs (in new but not in old)
        const extraIds = newIdsResult.rows
          .map(r => r[config.idField])
          .filter(id => id != null && !oldIds.has(id));
        
        console.log(`  ${tableName}: Found ${extraIds.length} extra records to delete`);
        
        if (extraIds.length === 0) {
          results[tableName] = { deleted: 0, message: 'No extra records' };
          continue;
        }
        
        // Delete in batches
        let totalDeleted = 0;
        const batchSize = 100;
        
        for (let i = 0; i < extraIds.length; i += batchSize) {
          const batchIds = extraIds.slice(i, i + batchSize);
          const placeholders = batchIds.map((_, idx) => `$${idx + 1}`).join(', ');
          
          const deleteResult = await newDbClient.query(
            `DELETE FROM ${config.newTable} WHERE "${config.idField}" IN (${placeholders})`,
            batchIds
          );
          totalDeleted += deleteResult.rowCount;
        }
        
        results[tableName] = { deleted: totalDeleted, message: `Deleted ${totalDeleted} extra records` };
        console.log(`  ✅ ${tableName}: Deleted ${totalDeleted} extra records`);
        
      } catch (tableError) {
        console.error(`  ❌ Error deleting extras from ${tableName}:`, tableError.message);
        results[tableName] = { deleted: 0, error: tableError.message };
      }
    }
    
    oldDbClient.release();
    newDbClient.release();
    await oldPool.end();
    
    res.json({
      success: true,
      data: { results },
      message: 'Extra records deleted successfully'
    });
    
  } catch (error) {
    console.error('❌ Error deleting extra records:', error);
    if (oldDbClient) oldDbClient.release();
    if (newDbClient) newDbClient.release();
    if (oldPool) { try { await oldPool.end(); } catch (e) { /* ignore */ } }
    
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============= FIX VIDEO URLS ENDPOINT =============
// POST /api/admin/fix-video-urls - Fix video URLs from video_id
router.post('/fix-video-urls', async (req, res) => {
  try {
    console.log('🎬 Fixing video URLs...');
    
    // Update YouTube video URLs
    const updateResult = await pool.query(`
      UPDATE __production_video 
      SET 
        url = 'https://www.youtube.com/watch?v=' || video_id,
        platform = 'youtube',
        thumbnail_url = 'https://img.youtube.com/vi/' || video_id || '/maxresdefault.jpg'
      WHERE video_id IS NOT NULL 
        AND video_id != '' 
        AND video_id != 'None'
        AND (url IS NULL OR url = '' OR url = 'None')
      RETURNING id, video_id, url
    `);
    
    console.log(`✅ Updated ${updateResult.rowCount} video URLs`);
    
    // Get stats after update
    const statsResult = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN url IS NOT NULL AND url != '' AND url != 'None' THEN 1 END) as with_url,
        COUNT(CASE WHEN url IS NULL OR url = '' OR url = 'None' THEN 1 END) as without_url,
        COUNT(CASE WHEN platform = 'youtube' THEN 1 END) as youtube,
        COUNT(CASE WHEN platform = 'vimeo' THEN 1 END) as vimeo,
        COUNT(CASE WHEN platform = 'local' THEN 1 END) as local,
        COUNT(CASE WHEN platform = 'other' OR platform IS NULL THEN 1 END) as other
      FROM __production_video
    `);
    
    res.json({
      success: true,
      message: `Fixed ${updateResult.rowCount} video URLs`,
      updatedVideos: updateResult.rows,
      stats: statsResult.rows[0]
    });
    
  } catch (error) {
    console.error('❌ Error fixing video URLs:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============= POPULATE LOOKUP TABLES ENDPOINT =============
// POST /api/admin/populate-lookup-tables - Ensure lookup tables have data
router.post('/populate-lookup-tables', async (req, res) => {
  try {
    console.log('📋 Checking and populating lookup tables...');
    
    const results = {
      production_type: { existing: 0, added: 0 },
      production_genre: { existing: 0, added: 0 },
      language: { existing: 0, added: 0 },
      performance_type: { existing: 0, added: 0 },
      production_category: { existing: 0, added: 0 }
    };
    
    // Check each table
    for (const table of Object.keys(results)) {
      const countResult = await pool.query(`SELECT COUNT(*) as count FROM __${table}`);
      results[table].existing = parseInt(countResult.rows[0].count, 10);
    }
    
    console.log('📊 Existing data:', results);
    
    res.json({
      success: true,
      message: 'Lookup tables checked',
      stats: results
    });
    
  } catch (error) {
    console.error('❌ Error checking lookup tables:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============= DATABASE DIAGNOSTICS ENDPOINT =============
// GET /api/admin/database-diagnostics - Get database health info
router.get('/database-diagnostics', async (req, res) => {
  try {
    console.log('🔍 Running database diagnostics...');
    
    const diagnostics = {};
    
    // Check lookup tables
    const lookupTables = [
      '__production_type',
      '__production_genre', 
      '__language',
      '__performance_type',
      '__production_category',
      '__production_video'
    ];
    
    diagnostics.lookupTables = {};
    for (const table of lookupTables) {
      try {
        const countResult = await pool.query(`SELECT COUNT(*) as count FROM ${table}`);
        diagnostics.lookupTables[table] = {
          exists: true,
          count: parseInt(countResult.rows[0].count, 10)
        };
      } catch (err) {
        diagnostics.lookupTables[table] = {
          exists: false,
          error: err.message
        };
      }
    }
    
    // Check productions with missing lookup IDs
    const missingIdsResult = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN type_id IS NULL THEN 1 END) as missing_type_id,
        COUNT(CASE WHEN genre_id IS NULL THEN 1 END) as missing_genre_id,
        COUNT(CASE WHEN language_id IS NULL THEN 1 END) as missing_language_id,
        COUNT(CASE WHEN institution_id IS NULL THEN 1 END) as missing_institution_id
      FROM __production
    `);
    diagnostics.productionsMissingIds = missingIdsResult.rows[0];
    
    // Check video stats
    const videoStatsResult = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN url IS NOT NULL AND url != '' AND url != 'None' THEN 1 END) as with_url,
        COUNT(CASE WHEN video_id IS NOT NULL AND video_id != '' AND video_id != 'None' THEN 1 END) as with_video_id
      FROM __production_video
    `);
    diagnostics.videoStats = videoStatsResult.rows[0];
    
    console.log('✅ Diagnostics complete:', diagnostics);
    
    res.json({
      success: true,
      diagnostics
    });
    
  } catch (error) {
    console.error('❌ Error running diagnostics:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
