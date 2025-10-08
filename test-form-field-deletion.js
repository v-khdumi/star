const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://aadmin:REDACTED@kha.postgres.database.azure.com:5432/REDACTED?sslmode=require'
});

async function testFormFieldDeletion() {
  console.log('🧪 Testing form field deletion persistence...\n');
  
  try {
    // 1. Check current count of form fields
    const beforeCount = await pool.query('SELECT COUNT(*) as count FROM form_fields WHERE is_active = true');
    console.log(`📊 Active form fields before test: ${beforeCount.rows[0].count}`);
    
    // 2. Create a test field
    const testFieldId = 'test_auto_recreate_' + Date.now();
    await pool.query(`
      INSERT INTO form_fields (entity_type, field_id, label, field_type, custom, is_active)
      VALUES ('person', $1, 'Test Auto Recreate', 'text', true, true)
    `, [testFieldId]);
    
    const afterCreate = await pool.query('SELECT COUNT(*) as count FROM form_fields WHERE is_active = true');
    console.log(`✅ Created test field. Active form fields: ${afterCreate.rows[0].count}`);
    
    // 3. Delete the test field (mark as inactive)
    await pool.query(`
      UPDATE form_fields 
      SET is_active = false, updated_at = CURRENT_TIMESTAMP
      WHERE field_id = $1 AND entity_type = 'person'
    `, [testFieldId]);
    
    const afterDeactivate = await pool.query('SELECT COUNT(*) as count FROM form_fields WHERE is_active = true');
    console.log(`🔄 Deactivated test field. Active form fields: ${afterDeactivate.rows[0].count}`);
    
    // 4. Wait a moment to see if any auto-recreation happens
    console.log('⏳ Waiting 3 seconds to check for auto-recreation...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const afterWait = await pool.query('SELECT COUNT(*) as count FROM form_fields WHERE is_active = true');
    console.log(`🔍 After waiting. Active form fields: ${afterWait.rows[0].count}`);
    
    // 5. Check if our test field was recreated
    const testFieldExists = await pool.query(`
      SELECT * FROM form_fields 
      WHERE field_id = $1 AND entity_type = 'person' AND is_active = true
    `, [testFieldId]);
    
    if (testFieldExists.rows.length > 0) {
      console.log('❌ TEST FAILED: Field was auto-recreated!');
      console.log('   Field details:', testFieldExists.rows[0]);
    } else {
      console.log('✅ TEST PASSED: Field remained deleted');
    }
    
    // 6. Clean up - permanently delete the test field
    await pool.query(`
      DELETE FROM form_fields 
      WHERE field_id = $1 AND entity_type = 'person'
    `, [testFieldId]);
    
    const finalCount = await pool.query('SELECT COUNT(*) as count FROM form_fields WHERE is_active = true');
    console.log(`🧹 Cleanup complete. Final active form fields: ${finalCount.rows[0].count}`);
    
    // 7. Check if there are any background processes creating fields
    console.log('\n🔍 Checking recent form field activity...');
    const recentFields = await pool.query(`
      SELECT entity_type, field_id, label, created_at, updated_at
      FROM form_fields 
      WHERE created_at > NOW() - INTERVAL '1 hour' OR updated_at > NOW() - INTERVAL '1 hour'
      ORDER BY updated_at DESC
      LIMIT 10
    `);
    
    if (recentFields.rows.length > 0) {
      console.log('Recent form field activity:');
      recentFields.rows.forEach(field => {
        console.log(`  - ${field.entity_type}.${field.field_id}: "${field.label}" (updated: ${field.updated_at})`);
      });
    } else {
      console.log('  No recent form field activity');
    }

  } catch (error) {
    console.error('❌ Error during test:', error);
  } finally {
    await pool.end();
  }
}

testFormFieldDeletion();
