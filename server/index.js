// Backend Express.js integrat pentru aplicația de performing arts
// 🔥 v8.0 - SURGICAL CACHE CLEAR + VERIFICATION
const express = require('express');
const cors = require('cors');
const path = require('path');
const pool = require('./config/database');
const { initializeDefaultAdmin } = require('./utils/adminInit');

console.log('🚀🚀🚀 SERVER STARTING v8.0 - SURGICAL CACHE CLEAR 🚀🚀🚀');
console.log('📅 Timestamp:', new Date().toISOString());

// NUCLEAR OPTION: Clear ALL Node.js cache
console.log('💣💣💣 NUCLEAR CACHE CLEAR - DELETING EVERYTHING...');
const cacheKeys = Object.keys(require.cache);
console.log(`📦 Total cached modules: ${cacheKeys.length}`);

cacheKeys.forEach(key => {
  // Don't delete node_modules, only our app files
  if (!key.includes('node_modules')) {
    console.log(`  💥 Deleting: ${key.substring(key.lastIndexOf('\\') + 1)}`);
    delete require.cache[key];
  }
});
console.log('✅✅✅ ALL APP CACHE CLEARED ✅✅✅');

// Import routes AFTER cache clear
console.log('📥 Loading auth routes...');
const authRoutes = require('./routes/auth');

console.log('📥 Loading admin routes...');
const adminRoutes = require('./routes/admin');

console.log('📥 Loading editor routes...');
const editorRoutes = require('./routes/editor');

console.log('📥 Loading AI routes...');
const aiRoutes = require('./routes/ai');

console.log('📥 Loading blog routes...');
const blogRoutes = require('./routes/blog');

// SURGICAL CACHE CLEAR: Force fresh load of general.js
console.log('🎯🎯🎯 SURGICAL CACHE CLEAR FOR GENERAL.JS 🎯🎯🎯');
const generalPath = require.resolve('./routes/general');
console.log('📍 general.js path:', generalPath);
if (require.cache[generalPath]) {
  console.log('💥 DELETING OLD general.js FROM CACHE');
  delete require.cache[generalPath];
} else {
  console.log('ℹ️ general.js not in cache (first load)');
}

console.log('📥📥📥 NOW Loading general.js (THIS SHOULD SHOW v7.0)...');
const generalRoutes = require('./routes/general');
console.log('✅✅✅ General routes LOADED! Check above for v7.0 message with 🔥🔥🔥 ☝️☝️☝️');

const duplicatesRoutes = require('./routes/duplicates');
const integratedDataRoutes = require('./routes/integrated-data');
const entitiesRoutes = require('./routes/entities');

const app = express();

// Configure port based on environment
const PORT = process.env.NODE_ENV === 'production' 
  ? (process.env.PORT || 8080)  // Production: use Azure's PORT or fallback to 8080
  : (process.env.BACKEND_PORT || 3002);  // Development: use 3002 for backend

console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
console.log(`🔧 Configured port: ${PORT}`);

// Middleware
app.use(cors());
app.use(express.json());

// Test database connection and initialize admin
(async () => {
  try {
    const client = await pool.connect();
    console.log('✅ Connected to PostgreSQL database');
    client.release();
    
    // Initialize default admin user if not exists
    try {
      await initializeDefaultAdmin();
    } catch (error) {
      console.error('⚠️ Warning: Could not initialize admin user:', error.message);
    }
  } catch (err) {
    console.error('❌ Error connecting to PostgreSQL:', err);
    // Don't exit in production, allow startup without DB initially
    if (process.env.NODE_ENV !== 'production') {
      process.exit(1);
    }
  }
})();

// API Routes (must come BEFORE static file serving)
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/editor', editorRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/blog', blogRoutes);
app.use('/api/admin/duplicates', duplicatesRoutes);
app.use('/api/integrated', integratedDataRoutes);
app.use('/api/entities', entitiesRoutes);
app.use('/api', generalRoutes);

// 🚨 EMERGENCY OVERRIDE: Fix /productions/:id route order issue
// This MUST come AFTER general routes to override any incorrectly ordered routes
console.log('🚨🚨🚨 REGISTERING EMERGENCY OVERRIDE FOR /productions/:id');
app.get('/api/productions/:id', async (req, res) => {
  console.log('🎯 OVERRIDE HIT /api/productions/:id with ID:', req.params.id);
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      SELECT p.*, i.name as institution_name, i.city as institution_city, 
             i.county as institution_county
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE p.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Production not found' });
    }

    res.json({ success: true, data: result.rows[0] });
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

// Serve static files AFTER API routes, but exclude /api routes
app.use(express.static(path.join(__dirname, '../build'), {
  setHeaders: (res, path) => {
    // Don't cache HTML files to ensure updates are seen
    if (path.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
  }
}));

// Serve React app for all other routes (except API routes)
app.get('*', (req, res, next) => {
  // Skip if this is an API route that wasn't handled above
  if (req.path.startsWith('/api/')) {
    return next(); // Let it fall through to a 404 or error handler
  }
  res.sendFile(path.join(__dirname, '../build/index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 Frontend: http://localhost:${PORT}`);
  console.log(`🔌 API: http://localhost:${PORT}/api`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🏗️ Environment: ${process.env.NODE_ENV || 'development'}`);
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