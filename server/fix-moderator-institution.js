const pool = require('./config/database');

(async () => {
  try {
    console.log('🏛️ Listing available institutions...');
    
    const institutionsResult = await pool.query(`
      SELECT id, name, description 
      FROM __institution 
      ORDER BY name 
      LIMIT 20
    `);
    
    console.log('Available institutions:');
    institutionsResult.rows.forEach((inst, index) => {
      console.log(`${index + 1}. ID: ${inst.id}, Name: "${inst.name}"`);
    });
    
    console.log('\n👤 Checking moderator2@test.com user...');
    
    const userResult = await pool.query(`
      SELECT id, email, first_name, last_name, institution_id, status
      FROM directus_users 
      WHERE email = 'moderator2@test.com'
    `);
    
    if (userResult.rows.length > 0) {
      const user = userResult.rows[0];
      console.log('User data:', user);
      
      // If user has no institution or invalid institution, assign the first available one
      if (!user.institution_id || user.institution_id === null) {
        console.log('❌ User has no institution assigned');
        
        if (institutionsResult.rows.length > 0) {
          const firstInstitution = institutionsResult.rows[0];
          console.log(`🔧 Assigning institution: ${firstInstitution.name} (ID: ${firstInstitution.id})`);
          
          const updateResult = await pool.query(`
            UPDATE directus_users 
            SET institution_id = $1 
            WHERE email = 'moderator2@test.com'
            RETURNING id, email, institution_id
          `, [firstInstitution.id]);
          
          if (updateResult.rows.length > 0) {
            console.log('✅ User updated successfully:', updateResult.rows[0]);
          }
        }
      } else {
        console.log('✅ User already has institution_id:', user.institution_id);
        
        // Verify the institution exists
        const instCheck = await pool.query('SELECT name FROM __institution WHERE id = $1', [user.institution_id]);
        if (instCheck.rows.length > 0) {
          console.log('✅ Institution exists:', instCheck.rows[0].name);
        } else {
          console.log('❌ Institution does not exist, need to fix...');
          
          if (institutionsResult.rows.length > 0) {
            const firstInstitution = institutionsResult.rows[0];
            console.log(`🔧 Assigning valid institution: ${firstInstitution.name} (ID: ${firstInstitution.id})`);
            
            const updateResult = await pool.query(`
              UPDATE directus_users 
              SET institution_id = $1 
              WHERE email = 'moderator2@test.com'
              RETURNING id, email, institution_id
            `, [firstInstitution.id]);
            
            if (updateResult.rows.length > 0) {
              console.log('✅ User updated successfully:', updateResult.rows[0]);
            }
          }
        }
      }
    } else {
      console.log('❌ User moderator2@test.com not found');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Full error:', error);
  } finally {
    await pool.end();
  }
})();
