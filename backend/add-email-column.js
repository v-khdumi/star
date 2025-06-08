const { Pool } = require('pg');
require('dotenv').config();

// Create pool instance
const pool = new Pool({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});

async function addEmailColumn() {
  let client;
  try {
    client = await pool.connect();
    
    console.log('Connected to database...');
    
    // Check if email column already exists
    const checkColumn = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = '__user' AND column_name = 'email'
    `);
    
    if (checkColumn.rows.length === 0) {
      console.log('Adding email column to __user table...');
      
      // Add email column
      await client.query('ALTER TABLE __user ADD COLUMN email VARCHAR(100) UNIQUE');
      
      // Create index on email
      await client.query('CREATE INDEX IF NOT EXISTS idx___user_email ON __user(email)');
      
      // Add comment on column
      await client.query("COMMENT ON COLUMN __user.email IS 'User email address (optional, unique if provided)'");
      
      console.log('Email column added successfully!');
    } else {
      console.log('Email column already exists');
    }
    
    // Check if admin user exists
    const adminCheck = await client.query("SELECT * FROM __user WHERE username = 'admin@starcemec.org'");
    
    if (adminCheck.rows.length === 0) {
      console.log('Creating admin user...');
      
      const bcrypt = require('bcryptjs');
      const adminUsername = process.env.admin_user1 || 'admin@starcemec.org';
      const adminPassword = process.env.admin_password1 || 'Parolamea123@';
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      
      await client.query(`
        INSERT INTO __user (username, email, password, first_name, last_name, enabled)
        VALUES ($1, $2, $3, 'Admin', 'User', true)
      `, [adminUsername, adminUsername, hashedPassword]);
      
      console.log('Admin user created successfully!');
      console.log(`Username/Email: ${adminUsername}`);
      console.log(`Password: ${adminPassword}`);
    } else {
      console.log('Admin user already exists');
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    if (client) {
      client.release();
    }
    await pool.end();
  }
}

addEmailColumn();
