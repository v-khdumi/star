const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://aadmin:REDACTED@kha.postgres.database.azure.com:5432/REDACTED?sslmode=require'
});

async function checkFormFields() {
  console.log('🔍 Checking form fields for undefined labels...\n');
  
  try {
    // Check for fields with NULL or empty labels
    const fieldsWithBadLabels = await pool.query(`
      SELECT id, entity_type, field_id, label, field_type, is_active
      FROM form_fields 
      WHERE label IS NULL OR label = '' OR label = 'undefined'
      ORDER BY entity_type, field_id
    `);
    
    console.log('❌ Fields with bad labels:');
    if (fieldsWithBadLabels.rows.length === 0) {
      console.log('  ✅ No fields found with NULL/empty/undefined labels');
    } else {
      fieldsWithBadLabels.rows.forEach(field => {
        console.log(`  - ${field.entity_type}.${field.field_id}: label="${field.label}" (${field.is_active ? 'active' : 'inactive'})`);
      });
    }
    
    console.log('\n📊 All form fields by entity:');
    
    const allFields = await pool.query(`
      SELECT entity_type, field_id, label, field_type, is_active, display_order
      FROM form_fields 
      ORDER BY entity_type, display_order, field_id
    `);
    
    const fieldsByEntity = allFields.rows.reduce((acc, field) => {
      if (!acc[field.entity_type]) acc[field.entity_type] = [];
      acc[field.entity_type].push(field);
      return acc;
    }, {});
    
    Object.keys(fieldsByEntity).forEach(entityType => {
      console.log(`\n${entityType.toUpperCase()}:`);
      fieldsByEntity[entityType].forEach(field => {
        const status = field.is_active ? '✅' : '❌';
        const label = field.label || 'NULL/UNDEFINED';
        console.log(`  ${status} ${field.field_id}: "${label}" (${field.field_type})`);
      });
    });

    // Fix fields with bad labels
    console.log('\n🔧 Fixing fields with undefined/empty labels...');
    
    const fieldsToFix = await pool.query(`
      SELECT id, entity_type, field_id, field_type
      FROM form_fields 
      WHERE label IS NULL OR label = '' OR label = 'undefined'
    `);

    for (const field of fieldsToFix.rows) {
      // Generate a proper label based on field_id
      let newLabel = field.field_id
        .split('_')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
      
      console.log(`  🔄 Fixing ${field.entity_type}.${field.field_id} -> "${newLabel}"`);
      
      await pool.query(`
        UPDATE form_fields 
        SET label = $1, updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
      `, [newLabel, field.id]);
    }

    console.log(`\n✅ Fixed ${fieldsToFix.rows.length} fields with bad labels`);

  } catch (error) {
    console.error('❌ Error checking form fields:', error);
  } finally {
    await pool.end();
  }
}

checkFormFields();
