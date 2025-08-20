const pool = require('./config/database');

async function checkEditorInstitutionData() {
  try {
    console.log('🔍 Checking editor and institution data...');
    
    // Check editor user
    console.log('\n📋 Editor users:');
    const editorUsers = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.institution_id, r.name as role_name
      FROM __users u
      LEFT JOIN __roles r ON u.role = r.id
      WHERE r.name IN ('editor', 'Editor')
    `);
    
    if (editorUsers.rows.length > 0) {
      editorUsers.rows.forEach(user => {
        console.log(`  Editor: ${user.email} (ID: ${user.id}, Institution: ${user.institution_id}, Role: ${user.role_name})`);
      });
    } else {
      console.log('  No editor users found');
    }
    
    // Check institutions
    console.log('\n🏛️  All institutions:');
    const institutions = await pool.query('SELECT id, name FROM __institution ORDER BY id');
    institutions.rows.forEach(inst => {
      console.log(`  Institution ID ${inst.id}: ${inst.name}`);
    });
    
    // Check productions by institution
    console.log('\n🎭 Productions by institution:');
    const prodByInst = await pool.query(`
      SELECT institution_id, COUNT(*) as production_count
      FROM __production 
      WHERE institution_id IS NOT NULL
      GROUP BY institution_id
      ORDER BY institution_id
    `);
    
    prodByInst.rows.forEach(row => {
      console.log(`  Institution ${row.institution_id}: ${row.production_count} productions`);
    });
    
    // Check specific institution 94 data
    console.log('\n🔍 Institution 94 (Teatrul Municipal Baia Mare) data:');
    const inst94Data = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM __production WHERE institution_id = 94) as productions,
        (SELECT COUNT(DISTINCT cast.performer_id) FROM __cast cast 
         INNER JOIN __production prod ON cast.production_id = prod.id 
         WHERE prod.institution_id = 94) as persons,
        (SELECT COUNT(DISTINCT pw.work_id) FROM __production_work pw
         INNER JOIN __production prod ON pw.production_id = prod.id 
         WHERE prod.institution_id = 94) as works
    `);
    
    if (inst94Data.rows.length > 0) {
      const data = inst94Data.rows[0];
      console.log(`  Productions: ${data.productions}`);
      console.log(`  Persons (through cast): ${data.persons}`);
      console.log(`  Works (through productions): ${data.works}`);
    }
    
  } catch (error) {
    console.error('❌ Error checking data:', error);
  } finally {
    process.exit(0);
  }
}

checkEditorInstitutionData();
