const pool = require('./config/database');

async function checkEditorFiltering() {
  try {
    console.log('🔍 Checking editor filtering implementation...');
    
    // Test database connection first
    await pool.query('SELECT 1 as test');
    console.log('✅ Database connected successfully');
    
    // Check institutions
    console.log('\n📋 Checking institutions:');
    const institutions = await pool.query('SELECT id, name FROM __institution ORDER BY id');
    institutions.rows.forEach(inst => {
      console.log(`  - ID: ${inst.id}, Name: ${inst.name}`);
    });

    // Check editor user
    console.log('\n👤 Checking editor user:');
    const editorUser = await pool.query(`
      SELECT u.id, u.email, u.institution_id, i.name as institution_name, r.name as role_name
      FROM __users u
      LEFT JOIN __institution i ON u.institution_id = i.id
      LEFT JOIN __roles r ON u.role = r.id
      WHERE u.email = 'Editor1@admin.com'
    `);
    
    if (editorUser.rows.length > 0) {
      console.log('Editor user data:', editorUser.rows[0]);
    } else {
      console.log('❌ Editor user not found!');
    }

    // Check productions for institution 94
    console.log('\n🎭 Checking productions for institution 94:');
    const productions = await pool.query(`
      SELECT id, title_ro, institution_id 
      FROM __production 
      WHERE institution_id = 94
      LIMIT 5
    `);
    console.log(`Found ${productions.rowCount} productions for institution 94`);
    productions.rows.forEach(prod => {
      console.log(`  - ID: ${prod.id}, Title: ${prod.title_ro}, Institution: ${prod.institution_id}`);
    });

    // Check persons related to institution 94 through cast
    console.log('\n👥 Checking persons for institution 94 through cast:');
    const persons = await pool.query(`
      SELECT DISTINCT p.id, p.first_name, p.last_name
      FROM __person p
      INNER JOIN __cast c ON p.id = c.performer_id
      INNER JOIN __production prod ON c.production_id = prod.id
      WHERE prod.institution_id = 94
      LIMIT 5
    `);
    console.log(`Found ${persons.rowCount} persons for institution 94`);
    persons.rows.forEach(person => {
      console.log(`  - ID: ${person.id}, Name: ${person.first_name} ${person.last_name}`);
    });    // Check works related to institution 94
    console.log('\n📚 Checking works for institution 94:');
    const works = await pool.query(`
      SELECT DISTINCT w.id, w.title
      FROM __work w
      INNER JOIN __production prod ON w.id = prod.work_id
      WHERE prod.institution_id = 94
      LIMIT 5
    `);
    console.log(`Found ${works.rowCount} works for institution 94`);
    works.rows.forEach(work => {
      console.log(`  - ID: ${work.id}, Title: ${work.title}`);
    });

  } catch (error) {
    console.error('❌ Error checking editor filtering:', error);
  } finally {
    process.exit(0);
  }
}

checkEditorFiltering();
