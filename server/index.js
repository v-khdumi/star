// Backend Express.js integrat pentru aplicația de performing arts
const express = require('express');
const cors = require('cors');
const path = require('path');
const pool = require('./config/database');
const { initializeDefaultAdmin } = require('./utils/adminInit');

// Import routes
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const editorRoutes = require('./routes/editor');
const aiRoutes = require('./routes/ai');
const blogRoutes = require('./routes/blog');
const { router: generalRoutes } = require('./routes/general');
const duplicatesRoutes = require('./routes/duplicates');

const app = express();

// Configure port based on environment
const PORT = process.env.NODE_ENV === 'production' 
  ? (process.env.PORT || 8080)  // Production: use Azure's PORT or fallback to 8080
  : (process.env.BACKEND_PORT || 3001);  // Development: use 3001 for backend

console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
console.log(`🔧 Configured port: ${PORT}`);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../build')));

// Test database connection and initialize admin
pool.connect(async (err, client, release) => {
  if (err) {
    console.error('❌ Error connecting to PostgreSQL:', err);
    // Don't exit in production, allow startup without DB initially
    if (process.env.NODE_ENV !== 'production') {
      process.exit(1);
    }
  } else {
    console.log('✅ Connected to PostgreSQL database');
    release();
    
    // Initialize default admin user if not exists
    try {
      await initializeDefaultAdmin();
    } catch (error) {
      console.error('⚠️ Warning: Could not initialize admin user:', error.message);
    }
  }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/editor', editorRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/blog', blogRoutes);
app.use('/api/admin/duplicates', duplicatesRoutes);
app.use('/api', generalRoutes);

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    await pool.query(`
      SELECT car.content_type, car.content_data, car.content_id, car.is_update,
             car.submitted_by, car.status, car.reviewed_by, car.approved_at,
             an.recipient_id, an.related_entity_id, an.read_at
      FROM content_approval_requests car
      CROSS JOIN admin_notifications an
      LIMIT 0
    `);
    
    res.set('Cache-Control', 'no-store').json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      release: process.env.STAR_RELEASE || null,
      database: 'connected'
    });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: 'Database readiness check failed'
    });
  }
});

app.use('/api', (req, res) => {
  res.status(404).json({ success: false, error: 'API route not found' });
});

// Serve React app for all other routes
app.get('*', (req, res) => {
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