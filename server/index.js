// Backend Express.js integrat pentru aplicația de performing arts
const express = require('express');
const cors = require('cors');
const path = require('path');
const pool = require('./config/database');
const config = require('./config');
const { initializeDefaultAdmin } = require('./utils/adminInit');

// Import routes
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const moderatorRoutes = require('./routes/moderator');
const aiRoutes = require('./routes/ai');
const blogRoutes = require('./routes/blog');
const generalRoutes = require('./routes/general');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../build')));

// Test database connection and initialize admin
pool.connect(async (err, client, release) => {
  if (err) {
    console.error('Error connecting to PostgreSQL:', err);
  } else {
    console.log('✅ Connected to PostgreSQL database');
    release();
    
    // Initialize default admin user if not exists
    await initializeDefaultAdmin();
  }
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/moderator', moderatorRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/blog', blogRoutes);
app.use('/api', generalRoutes);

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

// Serve React app for all other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../build/index.html'));
});

app.listen(config.PORT, () => {
  console.log(`🚀 Server running on port ${config.PORT}`);
  console.log(`🌐 Frontend: http://localhost:${config.PORT}`);
  console.log(`🔌 API: http://localhost:${config.PORT}/api`);
});