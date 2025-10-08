const express = require('express');
const router = express.Router();
const userPreferencesService = require('../services/userPreferencesService');
const aiMetricsService = require('../services/aiMetricsService');
const { authenticateToken } = require('../middleware/auth');

/**
 * User Preferences Routes
 */

// Get user preference by key
router.get('/preferences/:key', authenticateToken, async (req, res) => {
  try {
    const { key } = req.params;
    const userId = req.user.id;
    
    const result = await userPreferencesService.getUserPreference(userId, key);
    
    if (result.success) {
      res.json({
        success: true,
        data: {
          key,
          value: result.value,
          type: result.type,
          updated_at: result.updated_at
        }
      });
    } else {
      res.status(404).json({
        success: false,
        message: result.message || 'Preference not found'
      });
    }
  } catch (error) {
    console.error('Error getting user preference:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting preference'
    });
  }
});

// Set user preference
router.post('/preferences/:key', authenticateToken, async (req, res) => {
  try {
    const { key } = req.params;
    const { value, type = 'string' } = req.body;
    const userId = req.user.id;
    
    const result = await userPreferencesService.setUserPreference(userId, key, value, type);
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Preference saved successfully',
        data: result.data
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.error || 'Failed to save preference'
      });
    }
  } catch (error) {
    console.error('Error setting user preference:', error);
    res.status(500).json({
      success: false,
      message: 'Server error setting preference'
    });
  }
});

// Get all user preferences
router.get('/preferences', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const result = await userPreferencesService.getAllUserPreferences(userId);
    
    if (result.success) {
      res.json({
        success: true,
        data: result.data
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.error || 'Failed to get preferences'
      });
    }
  } catch (error) {
    console.error('Error getting all user preferences:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting preferences'
    });
  }
});

// Delete user preference
router.delete('/preferences/:key', authenticateToken, async (req, res) => {
  try {
    const { key } = req.params;
    const userId = req.user.id;
    
    const result = await userPreferencesService.deleteUserPreference(userId, key);
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Preference deleted successfully'
      });
    } else {
      res.status(404).json({
        success: false,
        message: result.message || 'Preference not found'
      });
    }
  } catch (error) {
    console.error('Error deleting user preference:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting preference'
    });
  }
});

// Migrate local preferences to database
router.post('/preferences/migrate', authenticateToken, async (req, res) => {
  try {
    const { localPreferences } = req.body;
    const userId = req.user.id;
    
    const result = await userPreferencesService.migrateLocalPreferences(userId, localPreferences);
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Preferences migrated successfully',
        data: result.migrations
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.error || 'Failed to migrate preferences'
      });
    }
  } catch (error) {
    console.error('Error migrating preferences:', error);
    res.status(500).json({
      success: false,
      message: 'Server error migrating preferences'
    });
  }
});

/**
 * AI Metrics Routes
 */

// Record AI metric
router.post('/ai-metrics', authenticateToken, async (req, res) => {
  try {
    const { method, duration, success, errorMessage, entityType } = req.body;
    const userId = req.user.id;
    
    const result = await aiMetricsService.recordMetric(
      userId, 
      method, 
      duration, 
      success, 
      errorMessage, 
      entityType
    );
    
    if (result.success) {
      res.json({
        success: true,
        message: 'Metric recorded successfully'
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.error || 'Failed to record metric'
      });
    }
  } catch (error) {
    console.error('Error recording AI metric:', error);
    res.status(500).json({
      success: false,
      message: 'Server error recording metric'
    });
  }
});

// Get AI performance metrics
router.get('/ai-metrics', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 100 } = req.query;
    
    const result = await aiMetricsService.getPerformanceMetrics(userId, parseInt(limit));
    
    if (result.success) {
      res.json({
        success: true,
        data: result.data
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.error || 'Failed to get metrics'
      });
    }
  } catch (error) {
    console.error('Error getting AI metrics:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting metrics'
    });
  }
});

// Clear AI metrics for user
router.delete('/ai-metrics', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const result = await aiMetricsService.clearMetrics(userId);
    
    if (result.success) {
      res.json({
        success: true,
        message: `Cleared ${result.deletedCount} metrics`
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.error || 'Failed to clear metrics'
      });
    }
  } catch (error) {
    console.error('Error clearing AI metrics:', error);
    res.status(500).json({
      success: false,
      message: 'Server error clearing metrics'
    });
  }
});

// Migrate session metrics to database
router.post('/ai-metrics/migrate', authenticateToken, async (req, res) => {
  try {
    const { sessionMetrics } = req.body;
    const userId = req.user.id;
    
    const result = await aiMetricsService.migrateSessionMetrics(userId, sessionMetrics);
    
    if (result.success) {
      res.json({
        success: true,
        message: `Migrated ${result.migratedCount} metrics successfully`
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.error || 'Failed to migrate metrics'
      });
    }
  } catch (error) {
    console.error('Error migrating AI metrics:', error);
    res.status(500).json({
      success: false,
      message: 'Server error migrating metrics'
    });
  }
});

/**
 * Admin Routes - For admins to view global metrics and manage system
 */

// Get global AI metrics summary (admin only)
router.get('/ai-metrics/summary', authenticateToken, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin' && req.user.role !== 'administrator') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }
    
    const { days = 7 } = req.query;
    const result = await aiMetricsService.getMetricsSummary(parseInt(days));
    
    if (result.success) {
      res.json({
        success: true,
        data: result.data
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.error || 'Failed to get metrics summary'
      });
    }
  } catch (error) {
    console.error('Error getting AI metrics summary:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting metrics summary'
    });
  }
});

// Cleanup old AI metrics (admin only)
router.post('/ai-metrics/cleanup', authenticateToken, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin' && req.user.role !== 'administrator') {
      return res.status(403).json({
        success: false,
        message: 'Admin access required'
      });
    }
    
    const result = await aiMetricsService.cleanupOldMetrics();
    
    if (result.success) {
      res.json({
        success: true,
        message: `Cleaned up ${result.deletedCount} old metrics`
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.error || 'Failed to cleanup metrics'
      });
    }
  } catch (error) {
    console.error('Error cleaning up AI metrics:', error);
    res.status(500).json({
      success: false,
      message: 'Server error cleaning up metrics'
    });
  }
});

module.exports = router;
