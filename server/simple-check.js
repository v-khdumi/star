const { Pool } = require('pg');

const pool = new Pool({
  host: 'kha.postgres.database.azure.com',
  port: 5432,
  database: 'performing_arts',
  user: 'aadmin',
  password: 'Parolamea123@',
  ssl: true,
});

async function simpleCheck() {
  try {
    console.log('Connecting to database...');
    const client = await pool.connect();
    console.log('Connected successfully!');
    
    // Simple count query
    const result = await client.query('SELECT COUNT(*) FROM __person');
    console.log('Person count:', result.rows[0].count);
    
    // Get a single person with all data
    const personResult = await client.query('SELECT * FROM __person WHERE id = 1 LIMIT 1');
    console.log('Sample person data:');
    console.log(JSON.stringify(personResult.rows[0], null, 2));
    
    client.release();
    await pool.end();
    
  } catch (error) {
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
  }
}

simpleCheck();
