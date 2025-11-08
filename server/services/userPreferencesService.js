const pool = require('../config/database');

/**
 * Service for managing user preferences in PostgreSQL database
 * Replaces localStorage for UI preferences to persist cross-device
 */
class UserPreferencesService {
  /**
   * Get user preference by key
   * @param {string} userId - User ID (UUID)
   * @param {string} key - Preference key (e.g., 'formTextSize')
   * @returns {Promise<object>} - Preference value and metadata
   */
  async getUserPreference(userId, key) {
    try {
      console.log(`🔍 Getting user preference: ${key} for user: ${userId}`);
      
      const query = `
        SELECT preference_value, preference_type, updated_at
        FROM user_preferences 
        WHERE user_id = $1 AND preference_key = $2
      `;
      
      const result = await pool.query(query, [userId, key]);
      
      if (result.rows.length === 0) {
        console.log(`⚠️ No preference found for key: ${key}`);
        return { success: false, message: 'Preference not found' };
      }
      
      const preference = result.rows[0];
      let value = preference.preference_value;
      
      // Parse value based on type
      switch (preference.preference_type) {
        case 'boolean':
          value = value === 'true';
          break;
        case 'number':
          value = parseFloat(value);
          break;
        case 'json':
          try {
            value = JSON.parse(value);
          } catch (e) {
            console.warn('Failed to parse JSON preference:', e);
          }
          break;
        // 'string' remains as is
      }
      
      return {
        success: true,
        value: value,
        type: preference.preference_type,
        updated_at: preference.updated_at
      };
    } catch (error) {
      console.error('Error getting user preference:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Set user preference
   * @param {string} userId - User ID (UUID)  
   * @param {string} key - Preference key
   * @param {any} value - Preference value
   * @param {string} type - Value type ('string', 'boolean', 'number', 'json')
   * @returns {Promise<object>} - Success status
   */
  async setUserPreference(userId, key, value, type = 'string') {
    try {
      console.log(`💾 Setting user preference: ${key} = ${value} (${type}) for user: ${userId}`);
      
      // Convert value to string for storage
      let valueStr = value;
      if (type === 'json') {
        valueStr = JSON.stringify(value);
      } else if (type === 'boolean') {
        valueStr = value.toString();
      } else if (type === 'number') {
        valueStr = value.toString();
      }
      
      const query = `
        INSERT INTO user_preferences (user_id, preference_key, preference_value, preference_type)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (user_id, preference_key) 
        DO UPDATE SET 
          preference_value = EXCLUDED.preference_value,
          preference_type = EXCLUDED.preference_type,
          updated_at = CURRENT_TIMESTAMP
        RETURNING *
      `;
      
      const result = await pool.query(query, [userId, key, valueStr, type]);
      
      console.log(`✅ User preference saved successfully`);
      return { success: true, data: result.rows[0] };
      
    } catch (error) {
      console.error('Error setting user preference:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all preferences for a user
   * @param {string} userId - User ID (UUID)
   * @returns {Promise<object>} - All user preferences
   */
  async getAllUserPreferences(userId) {
    try {
      console.log(`📋 Getting all preferences for user: ${userId}`);
      
      const query = `
        SELECT preference_key, preference_value, preference_type, updated_at
        FROM user_preferences 
        WHERE user_id = $1
        ORDER BY preference_key
      `;
      
      const result = await pool.query(query, [userId]);
      
      const preferences = {};
      result.rows.forEach(row => {
        let value = row.preference_value;
        
        // Parse value based on type
        switch (row.preference_type) {
          case 'boolean':
            value = value === 'true';
            break;
          case 'number':
            value = parseFloat(value);
            break;
          case 'json':
            try {
              value = JSON.parse(value);
            } catch (e) {
              console.warn('Failed to parse JSON preference:', e);
            }
            break;
        }
        
        preferences[row.preference_key] = {
          value: value,
          type: row.preference_type,
          updated_at: row.updated_at
        };
      });
      
      return { success: true, data: preferences };
      
    } catch (error) {
      console.error('Error getting all user preferences:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete user preference
   * @param {string} userId - User ID (UUID)
   * @param {string} key - Preference key to delete
   * @returns {Promise<object>} - Success status
   */
  async deleteUserPreference(userId, key) {
    try {
      console.log(`🗑️ Deleting user preference: ${key} for user: ${userId}`);
      
      const query = `
        DELETE FROM user_preferences 
        WHERE user_id = $1 AND preference_key = $2
        RETURNING *
      `;
      
      const result = await pool.query(query, [userId, key]);
      
      if (result.rows.length === 0) {
        return { success: false, message: 'Preference not found' };
      }
      
      console.log(`✅ User preference deleted successfully`);
      return { success: true, data: result.rows[0] };
      
    } catch (error) {
      console.error('Error deleting user preference:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Migrate existing localStorage preferences to database
   * Called when user logs in to preserve existing preferences
   * @param {string} userId - User ID (UUID)
   * @param {object} localPreferences - Preferences from localStorage
   * @returns {Promise<object>} - Migration status
   */
  async migrateLocalPreferences(userId, localPreferences) {
    try {
      console.log(`🔄 Migrating local preferences to database for user: ${userId}`);
      
      const migrations = [];
      
      // Common UI preferences to migrate
      const preferencesToMigrate = {
        'formTextSize': 'string',
        'theme': 'string',
        'language': 'string',
        'notifications': 'boolean'
      };
      
      for (const [key, type] of Object.entries(preferencesToMigrate)) {
        if (localPreferences[key] !== undefined) {
          const result = await this.setUserPreference(userId, key, localPreferences[key], type);
          migrations.push({ key, success: result.success });
        }
      }
      
      console.log(`✅ Migration completed: ${migrations.length} preferences processed`);
      return { success: true, migrations };
      
    } catch (error) {
      console.error('Error migrating local preferences:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = new UserPreferencesService();
