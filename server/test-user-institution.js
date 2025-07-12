const pool = require('./config/database');

async function testUserInstitution() {
  try {
    console.log('🧪 Testing user institution lookup...');
    
    // Simulate the exact query from /auth/me endpoint
    const userId = '4f83c2d9-8381-4733-b756-1d6a795bd5f5'; // moderator2@test.com ID
    
    console.log('🔍 Looking up user:', userId);
    
    const userResult = await pool.query('SELECT * FROM directus_users WHERE id = $1', [userId]);
    const user = userResult.rows[0];
    
    console.log('👤 User data:', {
      id: user.id,
      email: user.email,
      institution_id: user.institution_id,
      institution_id_type: typeof user.institution_id
    });
    
    if (user.institution_id) {
      console.log('🏛️ Looking for institution with ID:', user.institution_id, '(type:', typeof user.institution_id, ')');
      
      // Try direct query first (exact same as in /auth/me)
      const instQuery = 'SELECT name FROM __institution WHERE id = $1';
      const instResult = await pool.query(instQuery, [user.institution_id]);
      
      console.log('📊 Institution query result:', instResult.rows);
      
      if (instResult.rows.length > 0) {
        console.log('✅ Institution found:', instResult.rows[0].name);
      } else {
        console.log('❌ Institution not found with direct query');
        
        // Debug: show institution table structure
        const structResult = await pool.query(`
          SELECT column_name, data_type 
          FROM information_schema.columns 
          WHERE table_name = '__institution' 
          ORDER BY ordinal_position
        `);
        console.log('🔍 Institution table structure:', structResult.rows);
        
        // Debug: show some sample institutions
        const sampleResult = await pool.query('SELECT id, name FROM __institution LIMIT 3');
        console.log('🔍 Sample institutions:', sampleResult.rows);
      }
    } else {
      console.log('❌ User has no institution_id');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

testUserInstitution();
