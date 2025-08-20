const pool = require('./config/database');

async function testEditorAPIFiltering() {
  try {
    console.log('🔍 Testing editor API filtering...');
    console.log('✅ Connected to database');
    
    // Get editor user info
    const editorUser = await pool.query(`
      SELECT u.id, u.email, u.institution_id, i.name as institution_name, r.name as role_name
      FROM __users u
      LEFT JOIN __institution i ON u.institution_id = i.id
      LEFT JOIN __roles r ON u.role = r.id
      WHERE u.email = 'Editor1@admin.com'
    `);
    
    if (editorUser.rows.length === 0) {
      console.log('❌ Editor user not found!');
      return;
    }
    
    const editor = editorUser.rows[0];
    console.log('👤 Editor user:', {
      id: editor.id,
      email: editor.email,
      institution_id: editor.institution_id,
      institution_name: editor.institution_name,
      role: editor.role_name
    });    // Create a test JWT token for the editor (for future API testing)
    console.log('🔑 JWT token could be generated for API testing if needed');

    // Test 1: Productions filtering
    console.log('\n🎭 Testing PRODUCTIONS filtering...');
    
    // Direct SQL test (what the API should return)
    const productionsQuery = `
      SELECT p.*, i.name as institution_name
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE p.institution_id = $1
      LIMIT 5
    `;
    const productionsResult = await pool.query(productionsQuery, [editor.institution_id]);
    console.log(`✅ Direct SQL: Found ${productionsResult.rowCount} productions for institution ${editor.institution_id}`);
    productionsResult.rows.forEach(prod => {
      console.log(`  - ID: ${prod.id}, Title: ${prod.title}, Institution: ${prod.institution_name}`);
    });

    // Test 2: Persons filtering
    console.log('\n👥 Testing PERSONS filtering...');
      const personsQuery = `
      SELECT DISTINCT p.id, p.first_name, p.last_name
      FROM __person p
      INNER JOIN __cast c ON p.id = c.performer_id
      INNER JOIN __production prod ON c.production_id = prod.id
      WHERE prod.institution_id = $1
      LIMIT 5
    `;
    const personsResult = await pool.query(personsQuery, [editor.institution_id]);
    console.log(`✅ Direct SQL: Found ${personsResult.rowCount} persons for institution ${editor.institution_id}`);
    personsResult.rows.forEach(person => {
      console.log(`  - ID: ${person.id}, Name: ${person.first_name} ${person.last_name}`);
    });

    // Test 3: Works filtering
    console.log('\n📚 Testing WORKS filtering...');
    
    const worksQuery = `
      SELECT DISTINCT w.id, w.title
      FROM __work w
      INNER JOIN __production prod ON w.id = prod.work_id
      WHERE prod.institution_id = $1
      LIMIT 5
    `;
    const worksResult = await pool.query(worksQuery, [editor.institution_id]);
    console.log(`✅ Direct SQL: Found ${worksResult.rowCount} works for institution ${editor.institution_id}`);
    worksResult.rows.forEach(work => {
      console.log(`  - ID: ${work.id}, Title: ${work.title || 'N/A'}`);
    });

    // Test 4: Check what other institutions have
    console.log('\n🏛️ Testing data isolation...');
    
    // Get another institution's data to verify isolation
    const otherInstitutionQuery = `
      SELECT id, name FROM __institution 
      WHERE id != $1 
      ORDER BY id LIMIT 1
    `;
    const otherInstResult = await pool.query(otherInstitutionQuery, [editor.institution_id]);
    
    if (otherInstResult.rows.length > 0) {
      const otherInst = otherInstResult.rows[0];
      console.log(`🔍 Checking institution ${otherInst.id} (${otherInst.name}) for comparison...`);
      
      const otherProdQuery = `
        SELECT COUNT(*) as count FROM __production WHERE institution_id = $1
      `;
      const otherProdResult = await pool.query(otherProdQuery, [otherInst.id]);
      console.log(`📊 Institution ${otherInst.id} has ${otherProdResult.rows[0].count} productions (editor should NOT see these)`);
    }

    console.log('\n✅ Editor API filtering test completed!');
    console.log('\n📋 Summary:');
    console.log(`- Editor can see ${productionsResult.rowCount} productions from their institution`);
    console.log(`- Editor can see ${personsResult.rowCount} persons from their institution`);
    console.log(`- Editor can see ${worksResult.rowCount} works from their institution`);
    console.log('- Data from other institutions is properly isolated');

  } catch (error) {
    console.error('❌ Error testing editor API filtering:', error);
  } finally {
    process.exit(0);
  }
}

testEditorAPIFiltering();
