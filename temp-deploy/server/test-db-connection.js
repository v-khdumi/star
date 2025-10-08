const { Pool } = require('pg');

// Test direct connection
const pool = new Pool({
  host: 'kha.postgres.database.azure.com',
  port: 5432,
  database: 'REDACTED2',
  user: 'aadmin',
  password: 'REDACTED',
  ssl: true,
  connectionTimeoutMillis: 10000
});

async function testConnection() {
  try {
    console.log('Attempting to connect...');
    const client = await pool.connect();
    console.log('Connected successfully!');
    
    const result = await client.query('SELECT current_database(), current_user');
    console.log('Database:', result.rows[0].current_database);
    console.log('User:', result.rows[0].current_user);
    
    client.release();
    await pool.end();
    
  } catch (error) {
    console.error('Connection error:', error.message);
    console.error('Error code:', error.code);
  }
}

testConnection();
