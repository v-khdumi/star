const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const config = require('../config');

// Function to initialize default admin user
async function initializeDefaultAdmin() {
  try {
    console.log('🔍 Checking for default admin user...');
    
    // Check if admin user already exists
    const existingAdmin = await pool.query('SELECT id FROM directus_users WHERE email = $1', [config.DEFAULT_ADMIN.email]);
    
    if (existingAdmin.rows.length === 0) {
      console.log('🔧 Creating default admin user...');
      
      // Get admin role
      let adminRole = await pool.query('SELECT id FROM directus_roles WHERE name = $1', ['Administrator']);
      
      if (adminRole.rows.length === 0) {
        console.log('🆕 Creating Administrator role...');
        const roleId = require('crypto').randomUUID();
        await pool.query(`
          INSERT INTO directus_roles (id, name, icon, description, admin_access, app_access) 
          VALUES ($1, $2, $3, $4, $5, $6)
        `, [roleId, 'Administrator', 'verified_user', 'Administrator with full access', true, true]);
        adminRole = { rows: [{ id: roleId }] };
      }
      
      // Hash password
      const hashedPassword = await bcrypt.hash(config.DEFAULT_ADMIN.password, config.BCRYPT_SALT_ROUNDS);
      
      // Create admin user
      const userId = require('crypto').randomUUID();
      await pool.query(`
        INSERT INTO directus_users (id, email, password, first_name, last_name, role, status, created_on) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
      `, [userId, config.DEFAULT_ADMIN.email, hashedPassword, config.DEFAULT_ADMIN.first_name, config.DEFAULT_ADMIN.last_name, adminRole.rows[0].id, 'active']);
      
      console.log('✅ Default admin user created successfully!');
      console.log(`📧 Email: ${config.DEFAULT_ADMIN.email}`);
      console.log(`🔑 Password: ${config.DEFAULT_ADMIN.password}`);
      console.log(`🆔 User ID: ${userId}`);
    } else {
      console.log('✅ Default admin user already exists');
    }
  } catch (error) {
    console.error('❌ Error initializing default admin:', error);
  }
}

module.exports = {
  initializeDefaultAdmin
};
