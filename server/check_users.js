const pool = require('./config/database');

async function checkUsers() {
  try {
    console.log('Checking users in database...');
    
    const result = await pool.query(`
      SELECT id, username, first_name, last_name, institution_id
      FROM __user 
      WHERE username LIKE '%admin%' OR username LIKE '%test%'
      ORDER BY id
    `);
    
    console.log('Users found:');
    result.rows.forEach(row => {
      console.log(`ID: ${row.id} (type: ${typeof row.id})`);
      console.log(`Username: ${row.username}`);
      console.log(`Name: ${row.first_name} ${row.last_name}`);
      console.log(`Institution ID: ${row.institution_id}`);
      console.log('---');
    });
    
    // Check all users for admin role
    const allResult = await pool.query('SELECT id, username FROM __user ORDER BY id LIMIT 5');
    console.log('\nFirst 5 users in system:');
    allResult.rows.forEach(row => {
      console.log(`ID: ${row.id} (type: ${typeof row.id}), Username: ${row.username}`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkUsers();
