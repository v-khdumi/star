const pool = require('../config/database');

/**
 * Service for managing AI metrics in PostgreSQL database
 * Replaces sessionStorage for AI performance metrics to persist and analyze
 */
class AiMetricsService {
  /**
   * Record AI service metric
   * @param {string} userId - User ID (UUID), can be null for anonymous
   * @param {string} method - AI method name (e.g., 'searchPersonData')
   * @param {number} duration - Duration in milliseconds
   * @param {boolean} success - Whether the operation succeeded
   * @param {string} errorMessage - Error message if failed
   * @param {string} entityType - Entity type being processed
   * @returns {Promise<object>} - Success status
   */
  async recordMetric(userId, method, duration, success, errorMessage = null, entityType = null) {
    try {
      console.log(`📊 Recording AI metric: ${method} - ${duration}ms - ${success ? '✅' : '❌'}`);
      
      const query = `
        INSERT INTO ai_metrics (user_id, method, duration, success, error_message, entity_type)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `;
      
      const result = await pool.query(query, [
        userId, 
        method, 
        duration, 
        success, 
        errorMessage, 
        entityType
      ]);
      
      // Auto-cleanup old metrics periodically (1% chance per call)
      if (Math.random() < 0.01) {
        await this.cleanupOldMetrics();
      }
      
      return { success: true, data: result.rows[0] };
      
    } catch (error) {
      console.error('Error recording AI metric:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get performance metrics for a user or globally
   * @param {string} userId - User ID (UUID), null for global metrics
   * @param {number} limit - Maximum number of recent metrics to return
   * @returns {Promise<object>} - Performance statistics
   */
  async getPerformanceMetrics(userId = null, limit = 100) {
    try {
      console.log(`📈 Getting AI performance metrics for user: ${userId || 'global'}`);
      
      const baseQuery = `
        SELECT method, duration, success, error_message, entity_type, created_at
        FROM ai_metrics
        WHERE ($1::uuid IS NULL OR user_id = $1)
        ORDER BY created_at DESC
        LIMIT $2
      `;
      
      const result = await pool.query(baseQuery, [userId, limit]);
      const metrics = result.rows;
      
      if (metrics.length === 0) {
        return {
          success: true,
          data: {
            totalOperations: 0,
            successRate: 0,
            averageDuration: 0,
            recentMetrics: []
          }
        };
      }
      
      // Calculate statistics
      const totalOperations = metrics.length;
      const successfulOperations = metrics.filter(m => m.success).length;
      const successRate = Math.round((successfulOperations / totalOperations) * 100);
      const totalDuration = metrics.reduce((sum, m) => sum + m.duration, 0);
      const averageDuration = Math.round(totalDuration / totalOperations);
      
      // Get method breakdown
      const methodStats = {};
      metrics.forEach(metric => {
        if (!methodStats[metric.method]) {
          methodStats[metric.method] = { count: 0, successCount: 0, totalDuration: 0 };
        }
        methodStats[metric.method].count++;
        methodStats[metric.method].totalDuration += metric.duration;
        if (metric.success) {
          methodStats[metric.method].successCount++;
        }
      });
      
      // Format method statistics
      const methodBreakdown = Object.entries(methodStats).map(([method, stats]) => ({
        method,
        count: stats.count,
        successRate: Math.round((stats.successCount / stats.count) * 100),
        averageDuration: Math.round(stats.totalDuration / stats.count)
      }));
      
      return {
        success: true,
        data: {
          totalOperations,
          successRate,
          averageDuration,
          methodBreakdown,
          recentMetrics: metrics.slice(0, 10) // Last 10 operations
        }
      };
      
    } catch (error) {
      console.error('Error getting AI performance metrics:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Clear all AI metrics for a user or globally
   * @param {string} userId - User ID (UUID), null for all users (admin only)
   * @returns {Promise<object>} - Success status
   */
  async clearMetrics(userId = null) {
    try {
      console.log(`🧹 Clearing AI metrics for user: ${userId || 'all users'}`);
      
      let query, params;
      
      if (userId) {
        query = 'DELETE FROM ai_metrics WHERE user_id = $1';
        params = [userId];
      } else {
        query = 'DELETE FROM ai_metrics';
        params = [];
      }
      
      const result = await pool.query(query, params);
      
      console.log(`✅ Cleared ${result.rowCount} AI metrics`);
      return { success: true, deletedCount: result.rowCount };
      
    } catch (error) {
      console.error('Error clearing AI metrics:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Cleanup old AI metrics (older than 30 days)
   * Called automatically and can be called manually
   * @returns {Promise<object>} - Cleanup status
   */
  async cleanupOldMetrics() {
    try {
      console.log('🧹 Cleaning up old AI metrics (>30 days)');
      
      const query = `
        DELETE FROM ai_metrics 
        WHERE created_at < (CURRENT_TIMESTAMP - INTERVAL '30 days')
      `;
      
      const result = await pool.query(query);
      
      if (result.rowCount > 0) {
        console.log(`✅ Cleaned up ${result.rowCount} old AI metrics`);
      }
      
      return { success: true, deletedCount: result.rowCount };
      
    } catch (error) {
      console.error('Error cleaning up old AI metrics:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get AI metrics summary for admin dashboard
   * @param {number} days - Number of days to analyze (default: 7)
   * @returns {Promise<object>} - Summary statistics
   */
  async getMetricsSummary(days = 7) {
    try {
      console.log(`📊 Getting AI metrics summary for last ${days} days`);
      
      const query = `
        SELECT 
          method,
          entity_type,
          COUNT(*) as total_calls,
          COUNT(*) FILTER (WHERE success = true) as successful_calls,
          AVG(duration) as avg_duration,
          MIN(duration) as min_duration,
          MAX(duration) as max_duration,
          COUNT(DISTINCT user_id) as unique_users
        FROM ai_metrics 
        WHERE created_at >= (CURRENT_TIMESTAMP - INTERVAL '${days} days')
        GROUP BY method, entity_type
        ORDER BY total_calls DESC
      `;
      
      const result = await pool.query(query);
      
      return { success: true, data: result.rows };
      
    } catch (error) {
      console.error('Error getting AI metrics summary:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Migrate existing sessionStorage metrics to database
   * Called when user logs in to preserve existing metrics
   * @param {string} userId - User ID (UUID)
   * @param {Array} sessionMetrics - Metrics from sessionStorage
   * @returns {Promise<object>} - Migration status
   */
  async migrateSessionMetrics(userId, sessionMetrics) {
    try {
      console.log(`🔄 Migrating session metrics to database for user: ${userId}`);
      
      if (!Array.isArray(sessionMetrics) || sessionMetrics.length === 0) {
        return { success: true, migratedCount: 0 };
      }
      
      const migrations = [];
      
      for (const metric of sessionMetrics) {
        if (metric.method && metric.duration !== undefined && metric.success !== undefined) {
          const result = await this.recordMetric(
            userId,
            metric.method,
            metric.duration,
            metric.success,
            metric.error,
            metric.entityType
          );
          migrations.push(result.success);
        }
      }
      
      const successCount = migrations.filter(s => s).length;
      
      console.log(`✅ Migration completed: ${successCount}/${sessionMetrics.length} metrics migrated`);
      return { success: true, migratedCount: successCount };
      
    } catch (error) {
      console.error('Error migrating session metrics:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new AiMetricsService();
