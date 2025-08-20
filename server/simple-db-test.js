const pool = require('./config/database');

console.log('🔌 Testing database connection...');

pool.query('SELECT NOW() as current_time, current_database() as db_name')
  .then(result => {
    console.log('✅ Connected successfully!');
    console.log('Current time:', result.rows[0].current_time);
    console.log('Database:', result.rows[0].db_name);
    
    return pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
      LIMIT 20
    `);
  })
  .then(result => {
    console.log('\n📋 First 20 tables:');
    result.rows.forEach(row => console.log('-', row.table_name));
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Database error:', error.message);
    process.exit(1);
  });
