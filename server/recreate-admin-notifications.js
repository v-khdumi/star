const pool = require('./config/database');

async function recreateAdminNotificationsTable() {
  try {
    console.log('🔧 Recreating admin_notifications table completely...');
    
    // Drop the existing table completely
    await pool.query('DROP TABLE IF EXISTS admin_notifications CASCADE');
    console.log('🗑️ Old table dropped');
    
    // Create new table with ALL required columns
    await pool.query(`
      CREATE TABLE admin_notifications (
        id SERIAL PRIMARY KEY,
        recipient_id INTEGER REFERENCES __users(id),
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        type VARCHAR(50) DEFAULT 'info',
        status VARCHAR(20) DEFAULT 'unread',
        priority VARCHAR(20) DEFAULT 'normal',
        created_at TIMESTAMP DEFAULT NOW(),
        created_by INTEGER REFERENCES __users(id),
        data JSONB
      )
    `);
    
    console.log('✅ New admin_notifications table created with all columns');
    
    // Verify structure
    const result = await pool.query(`
      SELECT column_name, data_type, column_default 
      FROM information_schema.columns 
      WHERE table_name = 'admin_notifications'
      ORDER BY ordinal_position
    `);
    
    console.log('📋 Final table structure:');
    result.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (default: ${col.column_default || 'none'})`);
    });
    
    console.log('🎉 Table recreation complete!');
    
  } catch (error) {
    console.error('❌ Error recreating table:', error.message);
  } finally {
    process.exit(0);
  }
}

recreateAdminNotificationsTable();
