const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const config = require('../config');

// Function to initialize default admin user
async function initializeDefaultAdmin() {
  try {
    console.log('🔍 Checking for default admin user in __users...');
    
    // First, ensure __users table exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS __users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        role VARCHAR(50) DEFAULT 'viewer',
        status VARCHAR(20) DEFAULT 'active',
        language VARCHAR(10) DEFAULT 'ro',
        theme VARCHAR(20) DEFAULT 'auto',
        last_access TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Check if admin user already exists in __users
    const existingAdmin = await pool.query('SELECT id FROM __users WHERE email = $1', [config.DEFAULT_ADMIN.email]);
    
    if (existingAdmin.rows.length === 0) {
      console.log('🔧 Creating default admin user in __users...');
      
      // Hash password
      const hashedPassword = await bcrypt.hash(config.DEFAULT_ADMIN.password, config.BCRYPT_SALT_ROUNDS);
      
      // Create admin user in __users table
      const userId = await pool.query(`
        INSERT INTO __users (email, password, first_name, last_name, role, status) 
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING id
      `, [
        config.DEFAULT_ADMIN.email,
        hashedPassword,
        config.DEFAULT_ADMIN.firstName,
        config.DEFAULT_ADMIN.lastName,
        'admin',
        'active'
      ]);
      
      console.log('✅ Default admin user created in __users successfully');
      console.log('📧 Email:', config.DEFAULT_ADMIN.email);
      console.log('🔑 Password:', config.DEFAULT_ADMIN.password);
      console.log('🆔 User ID:', userId.rows[0].id);
      
    } else {
      console.log('✅ Admin user already exists in __users');
    }
    
  } catch (error) {
    console.error('❌ Error initializing default admin:', error.message);
    // Don't exit the process, just log the error and continue
  }
}

module.exports = { initializeDefaultAdmin };