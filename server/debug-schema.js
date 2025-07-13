const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'kha.postgres.database.azure.com',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'performing_arts',
  user: process.env.DB_USER || 'aadmin',
  password: process.env.DB_PASSWORD || 'Parolamea123@',
  ssl: process.env.DB_SSL === 'true' || true,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
  query_timeout: 10000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000
});

async function debugSchema() {
  let client;
  try {
    console.log('🔍 Starting database schema investigation...');
    
    // Test connection first
    client = await pool.connect();
    console.log('✅ Database connection successful');
    
    // Check directus_users table structure
    console.log('\n📊 Checking directus_users table structure:');
    const usersSchema = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = 'directus_users'
      ORDER BY ordinal_position
    `);
    console.log('directus_users columns:', usersSchema.rows);
    
    // Check __person table structure
    console.log('\n📊 Checking __person table structure:');
    const personSchema = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = '__person'
      ORDER BY ordinal_position
    `);
    console.log('__person columns:', personSchema.rows);
    
    // Check __production table structure
    console.log('\n📊 Checking __production table structure:');
    const productionSchema = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = '__production'
      ORDER BY ordinal_position
    `);
    console.log('__production columns:', productionSchema.rows);
    
    // Check __work table structure
    console.log('\n📊 Checking __work table structure:');
    const workSchema = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = '__work'
      ORDER BY ordinal_position
    `);
    console.log('__work columns:', workSchema.rows);
    
    // Check __institution table structure
    console.log('\n📊 Checking __institution table structure:');
    const institutionSchema = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns 
      WHERE table_name = '__institution'
      ORDER BY ordinal_position
    `);
    console.log('__institution columns:', institutionSchema.rows);
      // Sample data to understand relationships
    console.log('\n📊 Sample directus_users data:');
    const sampleUsers = await client.query(`
      SELECT id, email, first_name, last_name, institution_id, 
             last_access, status
      FROM directus_users 
      LIMIT 3
    `);
    console.log('Sample users:', sampleUsers.rows);
      console.log('\n📊 Sample __person data:');
    const samplePersons = await client.query(`
      SELECT id, first_name, last_name, last_edit_date, last_edit_user_id
      FROM __person 
      LIMIT 3
    `);
    console.log('Sample persons:', samplePersons.rows);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    if (client) {
      client.release();
    }
    await pool.end();
  }
}

debugSchema();
