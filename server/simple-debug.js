const pool = require('./config/database');

console.log('Starting debug script...');

(async () => {
  try {
    console.log('Connecting to database...');
    
    const result = await pool.query('SELECT 1 as test');
    console.log('Database connection successful:', result.rows);
    
    console.log('Checking moderator2@test.com...');
    const userResult = await pool.query(`
      SELECT id, email, first_name, last_name, institution_id, status
      FROM directus_users 
      WHERE email = $1
    `, ['moderator2@test.com']);
    
    console.log('User query result:', userResult.rows);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    console.log('Closing database connection...');
    await pool.end();
  }
})();
