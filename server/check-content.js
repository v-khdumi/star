const pool = require('./config/database');

async function checkContent() {
  try {
    console.log('🔍 Checking content for institutions...');
    
    // Get all institutions
    const institutions = await pool.query('SELECT id, name FROM __institution ORDER BY name LIMIT 5');
    
    for (const institution of institutions.rows) {
      console.log(`\n🏛️ Institution: ${institution.name} (ID: ${institution.id})`);
      
      // Count persons directly associated with institution
      const directPersons = await pool.query(
        'SELECT COUNT(*) FROM __person WHERE institution_id = $1',
        [institution.id]
      );
      
      // Count persons through cast relationships
      const castPersons = await pool.query(`
        SELECT COUNT(DISTINCT p.id) 
        FROM __person p
        JOIN __cast c ON p.id = c.performer_id
        JOIN __production prod ON c.production_id = prod.id
        WHERE prod.institution_id = $1
      `, [institution.id]);
      
      // Count productions
      const productions = await pool.query(
        'SELECT COUNT(*) FROM __production WHERE institution_id = $1',
        [institution.id]
      );
      
      // Count works directly associated
      const directWorks = await pool.query(
        'SELECT COUNT(*) FROM __work WHERE institution_id = $1',
        [institution.id]
      );
      
      // Count works through productions
      const productionWorks = await pool.query(`
        SELECT COUNT(DISTINCT w.id) 
        FROM __work w
        JOIN __production prod ON w.id = prod.work_id
        WHERE prod.institution_id = $1
      `, [institution.id]);
      
      console.log(`  📊 Direct persons: ${directPersons.rows[0].count}`);
      console.log(`  📊 Cast persons: ${castPersons.rows[0].count}`);
      console.log(`  📊 Productions: ${productions.rows[0].count}`);
      console.log(`  📊 Direct works: ${directWorks.rows[0].count}`);
      console.log(`  📊 Production works: ${productionWorks.rows[0].count}`);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error checking content:', error);
    process.exit(1);
  }
}

checkContent();
