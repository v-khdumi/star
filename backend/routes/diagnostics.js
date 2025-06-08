const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { protect, adminOnly } = require('../middleware/auth');

/**
 * @route GET /api/diagnostics/db-status
 * @desc Check the database connection status
 * @access Public - basic status check only 
 */
router.get('/db-status', async (req, res) => {
  try {
    // Simple query to verify database connection is alive
    const result = await db.query('SELECT NOW() as time');
    
    return res.json({
      status: 'ok',
      connected: true,
      time: result.rows[0].time,
      message: 'Database connection is healthy'
    });
  } catch (error) {
    console.error('Database connection check failed:', error);
    
    return res.status(500).json({
      status: 'error',
      connected: false,
      error: error.message,
      message: 'Database connection is not working'
    });
  }
});

/**
 * @route GET /api/diagnostics/db-pool
 * @desc Get database pool statistics
 * @access Admin only
 */
router.get('/db-pool', protect, adminOnly, async (req, res) => {
  try {
    const pool = db.pool;
    const stats = {
      totalCount: pool.totalCount,
      idleCount: pool.idleCount,
      waitingCount: pool.waitingCount,
      max: pool.options.max,
      status: 'healthy'
    };
    
    // Add a status indicator
    if (pool.waitingCount > 5) {
      stats.status = 'busy';
    }
    if (pool.totalCount >= pool.options.max) {
      stats.status = 'at_capacity';
    }
    
    return res.json(stats);
  } catch (error) {
    console.error('Error getting pool stats:', error);
    return res.status(500).json({
      error: 'Failed to get database pool statistics',
      message: error.message
    });
  }
});

/**
 * @route POST /api/diagnostics/reset-pool
 * @desc Reset the database connection pool (admin only)
 * @access Admin only
 */
router.post('/reset-pool', protect, adminOnly, async (req, res) => {
  try {
    // This essentially recreates the pool - use with caution
    await db.pool.end();
    
    // The pool will automatically be recreated on next query
    // Let's test it works
    const testQuery = await db.query('SELECT 1 as test');
    
    return res.json({
      status: 'success',
      message: 'Database connection pool has been reset',
      test: testQuery.rows[0].test === 1 ? 'passed' : 'failed'
    });
  } catch (error) {
    console.error('Error resetting pool:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Failed to reset database connection pool',
      error: error.message
    });
  }
});

module.exports = router;
