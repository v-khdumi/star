const pool = require('./config/database');

async function addPriorityColumn() {
  try {
    console.log('🔧 Adding priority column...');
    
    await pool.query(`
      ALTER TABLE admin_notifications 
      ADD COLUMN IF NOT EXISTS priority VARCHAR(20) DEFAULT 'normal'
    `);
    
    console.log('✅ Priority column added successfully!');
    
    // Verify it was added
    const result = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'admin_notifications' AND column_name = 'priority'
    `);
    
    console.log('✅ Priority column confirmed:', result.rows.length > 0);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    process.exit(0);
  }
}

addPriorityColumn();
