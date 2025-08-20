const pool = require('./config/database');

async function addMissingColumns() {
  try {
    console.log('🔧 Adding missing columns to admin_notifications...');
    
    // Add priority column
    await pool.query(`
      ALTER TABLE admin_notifications 
      ADD COLUMN IF NOT EXISTS priority VARCHAR(20) DEFAULT 'normal'
    `);
    
    console.log('✅ Added priority column');
    
    // Verify the structure
    const result = await pool.query(`
      SELECT column_name, data_type, column_default 
      FROM information_schema.columns 
      WHERE table_name = 'admin_notifications'
      ORDER BY ordinal_position
    `);
    
    console.log('📋 Current admin_notifications structure:');
    result.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (default: ${col.column_default})`);
    });
    
  } catch (error) {
    console.error('❌ Error adding columns:', error);
  } finally {
    process.exit(0);
  }
}

addMissingColumns();
