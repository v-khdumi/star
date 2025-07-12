const pool = require('./config/database');

(async () => {
  try {
    console.log('🔍 Checking moderator2@test.com user data...');
    
    // Check the user
    const userResult = await pool.query(`
      SELECT id, email, first_name, last_name, institution_id, status
      FROM directus_users 
      WHERE email = 'moderator2@test.com'
    `);
    
    if (userResult.rows.length > 0) {
      const user = userResult.rows[0];
      console.log('👤 User found:', user);
      
      if (user.institution_id) {
        console.log('🏛️ Checking institution with ID:', user.institution_id);
        
        // Check if institution exists
        const instResult = await pool.query(`
          SELECT id, name 
          FROM __institution 
          WHERE id = $1
        `, [user.institution_id]);
        
        if (instResult.rows.length > 0) {
          console.log('✅ Institution found:', instResult.rows[0]);
        } else {
          console.log('❌ Institution not found with ID:', user.institution_id);
          
          // List all institutions to see what's available
          const allInst = await pool.query('SELECT id, name FROM __institution LIMIT 10');
          console.log('📋 Available institutions:', allInst.rows);
        }
      } else {
        console.log('❌ User has no institution_id set');
      }
    } else {
      console.log('❌ User not found');
    }
    
    // Also check the registration link that was used
    console.log('\n🔗 Checking recent registration links...');
    const linksResult = await pool.query(`
      SELECT id, token, description, institution_id, current_uses, created_at
      FROM registration_links 
      ORDER BY created_at DESC 
      LIMIT 5
    `);
    
    console.log('Recent registration links:', linksResult.rows);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
})();
