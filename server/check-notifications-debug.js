const pool = require('./config/database');

async function checkNotifications() {
  try {
    console.log('🔍 Checking for notification-related tables...');
    
    // Check for notification tables
    const notificationTables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name LIKE '%notification%' 
      ORDER BY table_name
    `);
    
    console.log('📋 Notification tables:');
    if (notificationTables.rows.length === 0) {
      console.log('  ❌ No notification tables found');
    } else {
      notificationTables.rows.forEach(row => {
        console.log(`  - ${row.table_name}`);
      });
    }
    
    // Check for admin-related tables
    const adminTables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name LIKE '%admin%' 
      ORDER BY table_name
    `);
    
    console.log('\n📋 Admin-related tables:');
    if (adminTables.rows.length === 0) {
      console.log('  ❌ No admin tables found');
    } else {
      adminTables.rows.forEach(row => {
        console.log(`  - ${row.table_name}`);
      });
    }
    
    // List all tables
    const allTables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    console.log('\n📋 All available tables:');
    allTables.rows.forEach(row => {
      console.log(`  - ${row.table_name}`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    process.exit(0);
  }
}

checkNotifications();
