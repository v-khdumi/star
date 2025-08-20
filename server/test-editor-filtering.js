const pool = require('./config/database');
const jwt = require('jsonwebtoken');

async function testEditorFiltering() {
  try {
    console.log('🔍 Testing editor content filtering...');
    
    // First, get the editor user details
    const editorQuery = `
      SELECT u.*, i.name as institution_name 
      FROM __users u 
      LEFT JOIN __institution i ON u.institution_id = i.id 
      WHERE u.email = 'Editor1@admin.com'
    `;
    const editorResult = await pool.query(editorQuery);
    
    if (editorResult.rows.length === 0) {
      console.log('❌ Editor not found');
      return;
    }
    
    const editor = editorResult.rows[0];
    console.log('👤 Editor details:', {
      id: editor.id,
      email: editor.email,
      role: editor.role,
      institution_id: editor.institution_id,
      institution_name: editor.institution_name
    });
    
    // Test productions for this institution
    console.log('\n🎭 Testing productions filtering...');
    const productionsQuery = `
      SELECT p.*, i.name as institution_name
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE p.institution_id = $1
      LIMIT 5
    `;
    const productionsResult = await pool.query(productionsQuery, [editor.institution_id]);
    console.log(`Found ${productionsResult.rows.length} productions for institution ${editor.institution_id}`);
    
    productionsResult.rows.forEach((prod, index) => {
      console.log(`  ${index + 1}. ${prod.title} (Institution: ${prod.institution_name})`);
    });
    
    // Test persons associated with this institution (via cast in productions)
    console.log('\n👥 Testing persons filtering...');
    const personsQuery = `
      SELECT DISTINCT p.*, COUNT(cast.production_id) as productions_count
      FROM __person p
      INNER JOIN __cast cast ON p.id = cast.performer_id
      INNER JOIN __production prod ON cast.production_id = prod.id
      WHERE prod.institution_id = $1
      GROUP BY p.id
      LIMIT 5
    `;
    const personsResult = await pool.query(personsQuery, [editor.institution_id]);
    console.log(`Found ${personsResult.rows.length} persons associated with institution ${editor.institution_id}`);
    
    personsResult.rows.forEach((person, index) => {
      console.log(`  ${index + 1}. ${person.first_name} ${person.last_name} (${person.productions_count} productions)`);
    });
    
    // Test works associated with this institution (via productions)
    console.log('\n📚 Testing works filtering...');
    const worksQuery = `
      SELECT DISTINCT w.*, COUNT(prod.id) as productions_count
      FROM __work w
      INNER JOIN __production prod ON w.id = prod.work_id
      WHERE prod.institution_id = $1
      GROUP BY w.id
      LIMIT 5
    `;
    const worksResult = await pool.query(worksQuery, [editor.institution_id]);
    console.log(`Found ${worksResult.rows.length} works associated with institution ${editor.institution_id}`);
    
    worksResult.rows.forEach((work, index) => {
      console.log(`  ${index + 1}. ${work.name_ro || work.name_en || work.name} (${work.productions_count} productions)`);
    });
    
    // Test if queries work with editor authentication
    console.log('\n🔐 Testing authentication flow...');
    
    // Create a mock JWT token for testing
    const mockToken = jwt.sign({
      id: editor.id,
      email: editor.email,
      role: editor.role,
      institution_id: editor.institution_id
    }, process.env.JWT_SECRET || 'test-secret');
    
    console.log('✅ Mock token created for editor');
    console.log('Editor should see:');
    console.log(`  - ${productionsResult.rows.length} productions`);
    console.log(`  - ${personsResult.rows.length} persons`);
    console.log(`  - ${worksResult.rows.length} works`);
    console.log(`  - All from institution: ${editor.institution_name} (ID: ${editor.institution_id})`);
    
  } catch (error) {
    console.error('❌ Error testing editor filtering:', error);
  } finally {
    process.exit(0);
  }
}

testEditorFiltering();
