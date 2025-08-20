const pool = require('./config/database');

async function checkNotificationsTable() {
  try {
    console.log('🔍 Checking admin_notifications table structure...');
    
    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'admin_notifications'
      ORDER BY ordinal_position
    `);
    
    console.log('📋 admin_notifications columns:');
    result.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });
    
    // Check if there's any data
    const dataCount = await pool.query('SELECT COUNT(*) FROM admin_notifications');
    console.log(`📊 Rows in admin_notifications: ${dataCount.rows[0].count}`);
    
    if (parseInt(dataCount.rows[0].count) > 0) {
      const sampleData = await pool.query('SELECT * FROM admin_notifications LIMIT 1');
      console.log('🔍 Sample data:', sampleData.rows[0]);
    }
    
  } catch (error) {
    console.error('❌ Error checking notifications table:', error);
  } finally {
    process.exit(0);
  }
}

checkNotificationsTable();
