// Backend Express.js integrat pentru aplicația de performing arts
// 🔥 v11.0 - FIXED ROUTE ORDER: generalRoutes FIRST FOR /productions SORTING
const express = require('express');
const cors = require('cors');
const path = require('path');
const { initializePool, getPool, initializeProductionPool } = require('./config/database');
const { initializeDefaultAdmin } = require('./utils/adminInit');

// 🔒 SECURITY MIDDLEWARE
const {
  helmetConfig,
  limiter,
  sanitizeData,
  hppProtection,
  validateRequestSize,
  getCorsOptions,
  securityLogger,
} = require('./middleware/security');

// ⚠️ ERROR HANDLERS
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

console.log('🚀🚀🚀 SERVER STARTING v11.0 - ROUTE ORDER FIXED 🚀🚀🚀');
console.log('📅 Timestamp:', new Date().toISOString());
console.log('🎯 CRITICAL FIX: generalRoutes registered FIRST to handle /productions sorting!');

// NUCLEAR OPTION: Clear ALL Node.js cache
console.log('💣💣💣 NUCLEAR CACHE CLEAR - DELETING EVERYTHING...');
const cacheKeys = Object.keys(require.cache);
console.log(`📦 Total cached modules: ${cacheKeys.length}`);

cacheKeys.forEach(key => {
  // Don't delete node_modules, only our app files
  // ⚠️ CRITICAL: Don't delete database.js - it holds the pool state!
  if (!key.includes('node_modules') && !key.includes('database.js')) {
    console.log(`  💥 Deleting: ${key.substring(key.lastIndexOf('\\') + 1)}`);
    delete require.cache[key];
  }
});
console.log('✅✅✅ ALL APP CACHE CLEARED ✅✅✅');

const app = express();

// Configure port based on environment
const PORT = process.env.NODE_ENV === 'production' 
  ? (process.env.PORT || 8080)  // Production: use Azure's PORT or fallback to 8080
  : (process.env.BACKEND_PORT || 3002);  // Development: use 3002 for backend

console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
console.log(`🔧 Configured port: ${PORT}`);

// 🔒 SECURITY MIDDLEWARE - APPLIED FIRST!
console.log('🔒 Applying security middleware...');
app.use(helmetConfig); // Security headers
app.use(securityLogger); // Log suspicious requests
app.use(validateRequestSize); // Prevent huge requests
app.use(limiter); // Rate limiting global
app.use(sanitizeData); // NoSQL injection protection
app.use(hppProtection); // HTTP Parameter Pollution protection

// CORS cu configurare securizată
app.use(cors(getCorsOptions()));

// Body parsers
app.use(express.json({ limit: '10mb' })); // Limită body JSON
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 🖼️ Serve uploaded images as static files
console.log('🖼️ Configuring static file serving for uploads...');
// Use path relative to server directory (works in both local and Docker)
const uploadsPath = path.join(__dirname, 'uploads/images');
app.use('/uploads/images', express.static(uploadsPath));
console.log(`✅ Static uploads directory configured: ${uploadsPath}`);

// 🎥 Serve uploaded videos as static files
// Use path relative to server directory (works in both local and Docker)
const videosPath = path.join(__dirname, 'uploads/videos');
app.use('/uploads/videos', express.static(videosPath));
console.log(`✅ Static videos directory configured: ${videosPath}`);

// Initialize database and load routes AFTER initialization
async function initializeServer() {
  let pool; // Declare pool variable for use in this function's routes
    try {    // Initialize database pool FIRST - ALWAYS call initializePool()
    console.log('🔐 Initializing database connection...');
    await initializePool();
    pool = getPool();
    
    // Test the connection
    const client = await pool.connect();
    const dbResult = await client.query('SELECT current_database()');
    console.log(`✅ Connected to PostgreSQL database: ${dbResult.rows[0].current_database}`);
    client.release();
    
    // 🆕 Initialize production_arts_v2 pool for image retrieval
    console.log('🔐 Initializing production_arts_v2 database connection...');
    try {
      await initializeProductionPool();
      console.log('✅ Production database pool initialized successfully');
    } catch (error) {
      console.warn('⚠️ Warning: Could not initialize production pool:', error.message);
      console.warn('⚠️ Image retrieval from production_arts_v2 will not be available');
    }
    
    // Initialize default admin user if not exists
    try {
      await initializeDefaultAdmin();
    } catch (error) {
      console.error('⚠️ Warning: Could not initialize admin user:', error.message);
    }

    // NOW import routes AFTER database is initialized
    console.log('📥 Loading routes AFTER database initialization...');
    
    const authRoutes = require('./routes/auth');
    const adminRoutes = require('./routes/admin');
    const editorRoutes = require('./routes/editor');
    const aiRoutes = require('./routes/ai');
    const blogRoutes = require('./routes/blog');
    
    // SURGICAL CACHE CLEAR: Force fresh load of general.js
    console.log('🎯🎯🎯 SURGICAL CACHE CLEAR FOR GENERAL.JS 🎯🎯🎯');
    const generalPath = require.resolve('./routes/general');
    if (require.cache[generalPath]) {
      console.log('💥 DELETING OLD general.js FROM CACHE');
      delete require.cache[generalPath];
    }
    
    const generalRoutes = require('./routes/general');    const duplicatesRoutes = require('./routes/duplicates');
    const integratedDataRoutes = require('./routes/integrated-data');
    const entitiesRoutes = require('./routes/entities');
    const imageRoutes = require('./routes/images');
    const videoRoutes = require('./routes/videos');
    const teamRoutes = require('./routes/team');
    const institutionsRouter = require('./routes/institutions');

    console.log('✅ All routes loaded successfully!');    // Register API Routes (must come BEFORE static file serving)
    // ⚠️ CRITICAL ORDER: generalRoutes MUST come FIRST to handle /productions with sorting!
    app.use('/api', generalRoutes);  // 🎯 MOVED TO TOP - handles /productions with alphabetical sorting
    app.use('/api/auth', authRoutes);
    app.use('/api/admin', adminRoutes);
    app.use('/api/editor', editorRoutes);
    app.use('/api/ai', aiRoutes);
    app.use('/api/blog', blogRoutes);
    app.use('/api/admin/duplicates', duplicatesRoutes);
    app.use('/api/integrated', integratedDataRoutes);
    app.use('/api/entities', entitiesRoutes);  // ⚠️ This also defines /productions but will be ignored now
    app.use('/api', imageRoutes);
    app.use('/api', videoRoutes);
    app.use('/api', teamRoutes);
    app.use('/api/institutions', institutionsRouter);
    console.log('✅ Institutions router mounted at /api/institutions');

    console.log('✅ All routes registered successfully!');
    console.log('🎯 generalRoutes registered FIRST - /productions endpoint prioritized!');

    // 🚨 EMERGENCY OVERRIDE: Fix /productions/:id route order issue
    // This MUST come AFTER general routes to override any incorrectly ordered routes
    console.log('🚨🚨🚨 REGISTERING EMERGENCY OVERRIDE FOR /productions/:id');
    app.get('/api/productions/:id', async (req, res) => {
      console.log('🎯 OVERRIDE HIT /api/productions/:id with ID:', req.params.id);
      try {
        const { id } = req.params;
        
        // FIXED: Added JOINs to lookup tables for type, genre, language, category
        const result = await pool.query(`
          SELECT 
            p.*,
            i.name as institution_name, 
            i.city as institution_city, 
            i.county as institution_county,
            pt.name as type_name,
            pg.name as genre_name,
            l.name as language_name,
            cat.name as category_name,
            parent.title as parent_title,
            parent.id as parent_production_id
          FROM __production p
          LEFT JOIN __institution i ON p.institution_id = i.id
          LEFT JOIN __production_type pt ON p.type_id = pt.id
          LEFT JOIN __production_genre pg ON p.genre_id = pg.id
          LEFT JOIN __language l ON p.language_id = l.id
          LEFT JOIN __production_category cat ON p.category_id = cat.id
          LEFT JOIN __production parent ON p.parent_id = parent.id
          WHERE p.id = $1
        `, [id]);

        if (result.rows.length === 0) {
          return res.status(404).json({ success: false, error: 'Production not found' });
        }

        const production = result.rows[0];
        
        // Map joined fields to expected names for frontend compatibility
        if (production.type_name && !production.production_type) {
          production.production_type = production.type_name;
        }
        if (production.genre_name && !production.genre) {
          production.genre = production.genre_name;
        }
        if (production.language_name && !production.language) {
          production.language = production.language_name;
        }
        if (production.category_name && !production.category) {
          production.category = production.category_name;
        }
        
        // Calculate duration from hours/minutes if duration field is empty
        if (!production.duration && (production.hours || production.minutes)) {
          const hours = production.hours || 0;
          const minutes = production.minutes || 0;
          if (hours > 0 && minutes > 0) {
            production.duration = `${hours}h ${minutes}min`;
          } else if (hours > 0) {
            production.duration = `${hours}h`;
          } else if (minutes > 0) {
            production.duration = `${minutes} min`;
          }
        }

        res.json({ success: true, data: production });
      } catch (error) {
        console.error('❌ Error getting production:', error);
        res.status(500).json({ success: false, error: error.message });
      }
    });
    console.log('✅ OVERRIDE ROUTE REGISTERED!');

    // Health check endpoint
    app.get('/health', async (req, res) => {
      try {
        // Test database connection
        const client = await pool.connect();
        await client.query('SELECT 1');
        client.release();
        
        res.json({
          status: 'healthy',
          timestamp: new Date().toISOString(),
          uptime: process.uptime(),
          database: 'connected'
        });
      } catch (error) {
        console.error('Health check failed:', error);
        res.status(503).json({
          status: 'unhealthy',
          timestamp: new Date().toISOString(),
          error: 'Database connection failed'
        });
      }
    });

    // 🔍 VERIFICARE SPECTACOLE REPLIKA - Endpoint principal
    app.get('/api/test/replika-check', async (req, res) => {
      console.log('🔍 Verificare spectacole noi Centrul Replika');
      
      try {
        // Spectacole din ultimele 90 de zile (folosim created_at pentru filtrare temporală)
        const recentQuery = `
          SELECT COUNT(*) as total
          FROM __production
          WHERE created_at >= NOW() - INTERVAL '90 days'
        `;
        const recentResult = await pool.query(recentQuery);
        const totalRecent = parseInt(recentResult.rows[0].total);    // Spectacole Replika din ultimele 90 de zile
        const replikaQuery = `
          SELECT 
            p.id,
            p.title,
            p.premiere_date,
            p.description,
            p.institution_id,
            i.name as institution_name,
            p.created_at,
            p.updated_at
          FROM __production p
          LEFT JOIN __institution i ON p.institution_id = i.id
          WHERE p.created_at >= NOW() - INTERVAL '90 days'
            AND (
              p.description ILIKE '%replika%' OR
              p.description ILIKE '%centrul replika%' OR
              i.name ILIKE '%replika%'
            )
          ORDER BY p.created_at DESC
        `;
        const replikaResult = await pool.query(replikaQuery);
        const replikaCount = replikaResult.rowCount;

        // Găsește institution_id și institution_name pentru Centrul Replika
        const replikaInstitution = replikaResult.rows.find(p => p.institution_name?.toLowerCase().includes('replika'));

        console.log(`✅ Găsite ${replikaCount} spectacole Replika din ${totalRecent} spectacole adăugate în ultimele 90 de zile`);

        res.json({
          success: true,
          total: replikaCount,
          totalRecent,
          replikaCount,
          institution_id: replikaInstitution?.institution_id || null,
          institution_name: replikaInstitution?.institution_name || 'Centrul Replika',
          days_checked: 90,
          productions: replikaResult.rows,
          message: `Găsite ${replikaCount} spectacole Replika din ${totalRecent} spectacole adăugate în ultimele 90 de zile`,
          timestamp: new Date().toISOString()
        });
        
      } catch (error) {
        console.error('❌ Eroare verificare Replika:', error);
        res.status(500).json({
          success: false,
          error: error.message
        });
      }
    });

    // 🧪 TEMPORARY TEST ENDPOINT: Verificare spectacole Centrul Replika
    app.get('/api/test-replika', async (req, res) => {
      console.log('🧪 TEST ENDPOINT: Verificare spectacole Centrul Replika');
      
      try {
        // Query 1: Spectacole Replika (primele 10)
        const replikaResult = await pool.query(`
          SELECT 
            id,
            title,
            premiere_date,
            institution_name,
            created_at,
            updated_at
          FROM productions
          WHERE institution_name ILIKE '%replika%'
          ORDER BY premiere_date DESC NULLS LAST
          LIMIT 10;
        `);

        // Query 2: Statistici generale
        const statsResult = await pool.query(`
          SELECT 
            COUNT(*) as total_spectacole,
            COUNT(CASE WHEN institution_name ILIKE '%replika%' THEN 1 END) as total_replika,
            COUNT(CASE WHEN created_at > NOW() - INTERVAL '30 days' THEN 1 END) as adaugate_ultima_luna,
            COUNT(CASE WHEN institution_name ILIKE '%replika%' AND created_at > NOW() - INTERVAL '30 days' THEN 1 END) as replika_ultima_luna
          FROM productions;
        `);

        // Query 3: Ultimele 20 spectacole adăugate
        const recentResult = await pool.query(`
          SELECT 
            id,
            title,
            institution_name,
            premiere_date,
            created_at
          FROM productions
          ORDER BY created_at DESC
          LIMIT 20;
        `);

        // Construiește răspunsul
        const response = {
          success: true,
          timestamp: new Date().toISOString(),
          spectacole_replika: {
            total: replikaResult.rowCount,
            data: replikaResult.rows
          },
          statistici: statsResult.rows[0],
          ultimele_adaugate: {
            total: recentResult.rowCount,
            data: recentResult.rows,
            replika_in_ultimele_20: recentResult.rows.filter(r => 
              r.institution_name && r.institution_name.toLowerCase().includes('replika')
            ).length
          }
        };

        console.log('✅ TEST COMPLET - Rezultate:');
        console.log(`   Spectacole Replika: ${response.spectacole_replika.total}`);
        console.log(`   Total spectacole: ${response.statistici.total_spectacole}`);
        console.log(`   Replika în ultimele 20: ${response.ultimele_adaugate.replika_in_ultimele_20}`);

        res.json(response);
        
      } catch (error) {
        console.error('❌ Eroare test Replika:', error);
        res.status(500).json({
          success: false,
          error: error.message,
          stack: error.stack
        });
      }    });    console.log('🧪 TEST ENDPOINT /api/test-replika ÎNREGISTRAT!');
    
    // ============================================================================
    // DATABASE MIGRATION ENDPOINT - Add tableaux column
    // ============================================================================
    app.post('/migrate/add-tableaux', async (req, res) => {
      console.log('🔄 Migration request: Add tableaux column');
      
      try {
        // Check if column already exists
        const checkResult = await pool.query(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_name = '__production' 
            AND column_name = 'tableaux'
        `);
        
        if (checkResult.rows.length > 0) {
          console.log('✅ Column "tableaux" already exists');
          return res.json({
            success: true,
            message: 'Column "tableaux" already exists in __production table',
            alreadyExists: true
          });
        }
        
        console.log('➕ Adding tableaux column...');
        
        // Add the column
        await pool.query(`
          ALTER TABLE __production 
          ADD COLUMN tableaux VARCHAR(50)
        `);
        
        // Add comment
        await pool.query(`
          COMMENT ON COLUMN __production.tableaux 
          IS 'Number of tableaux or scenes in the production'
        `);
        
        console.log('✅ Successfully added "tableaux" column!');
        
        // Verify the column
        const verifyResult = await pool.query(`
          SELECT 
            column_name, 
            data_type, 
            character_maximum_length,
            is_nullable
          FROM information_schema.columns
          WHERE table_name = '__production' 
            AND column_name IN ('acts', 'tableaux')
          ORDER BY ordinal_position
        `);
        
        res.json({
          success: true,
          message: 'Successfully added "tableaux" column to __production table',
          columns: verifyResult.rows
        });
        
      } catch (error) {
        console.error('❌ Migration failed:', error);
        res.status(500).json({
          success: false,
          error: error.message,
          stack: error.stack
        });
      }
    });
    
    console.log('🔄 MIGRATION ENDPOINT /migrate/add-tableaux ÎNREGISTRAT!');
    
    // ============================================================================
    // SERVE STATIC FILES - Must come AFTER API routes
    // ============================================================================
    const buildPath = process.env.NODE_ENV === 'production' 
      ? path.join(__dirname, './public')
      : path.join(__dirname, '../build');    console.log(`📁 Serving static files from: ${buildPath}`);

    app.use(express.static(buildPath, {
      setHeaders: (res, filePath) => {
        // AGGRESSIVE CACHE BUSTING - Force reload for ALL files
        if (filePath.endsWith('.html')) {
          // HTML files - never cache
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
          res.setHeader('Pragma', 'no-cache');
          res.setHeader('Expires', '0');
        } else if (filePath.endsWith('.js') || filePath.endsWith('.css')) {
          // JS/CSS - short cache (1 hour) but must revalidate
          res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
        } else {
          // Images, fonts, etc - longer cache
          res.setHeader('Cache-Control', 'public, max-age=86400');
        }
      }
    }));    // Serve React app for all other routes (except API routes and static files)
    app.get('*', (req, res, next) => {
      // Skip if this is an API route
      if (req.path.startsWith('/api/')) {
        return next(); // Let it fall through to a 404 or error handler
      }
      
      // Skip if this is a static file request (has file extension)
      const hasFileExtension = /\.[a-zA-Z0-9]+$/.test(req.path);
      if (hasFileExtension) {
        return next(); // Let express.static handle it or 404
      }
      
      res.sendFile(path.join(buildPath, 'index.html'));
    });

    // 🚨 ERROR HANDLERS - LAST!
    app.use(notFoundHandler); // 404 handler
    app.use(errorHandler); // Global error handler

    // ============================================================================
    // START SERVER - Only after ALL routes are registered
    // ============================================================================
    app.listen(PORT, '0.0.0.0', () => {
      console.log('🎉🎉🎉 SERVER FULLY INITIALIZED AND READY! 🎉🎉🎉');
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`🌐 Frontend: http://localhost:${PORT}`);
      console.log(`🔌 API: http://localhost:${PORT}/api`);
      console.log(`📊 Health check: http://localhost:${PORT}/health`);
      console.log(`🔒 Security: Helmet + Rate Limiting + Sanitization ACTIVE`);
      console.log(`🏗️ Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log('✅ All API routes are NOW accessible!');
    });
    
  } catch (err) {
    console.error('❌ Error initializing server:', err);
    // Don't exit in production, allow startup without DB initially
    if (process.env.NODE_ENV !== 'production') {
      process.exit(1);
    }
  }
}

// Call initialization - server will start when ready
initializeServer().catch(err => {
  console.error('💥 FATAL: Server initialization failed:', err);
  process.exit(1);
});

// Graceful shutdown handling for Azure
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('🛑 SIGINT received, shutting down gracefully...');
  process.exit(0);
});

// Unhandled rejection handling
process.on('unhandledRejection', (reason, promise) => {
  console.error('⚠️ Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});