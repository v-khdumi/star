const pool = require('./config/database');

async function checkUserIds() {
  try {
    console.log('🔍 Checking user IDs and their types...');
    
    // Get users with their IDs
    const users = await pool.query('SELECT id, email, first_name, last_name FROM __users ORDER BY id');
    console.log('\n👥 Users in database:');
    users.rows.forEach(user => {
      console.log(`  - ID: ${user.id} (${typeof user.id}), Email: ${user.email}, Name: ${user.first_name} ${user.last_name}`);
    });
    
    // Check notifications and their recipient_id types
    const notifications = await pool.query('SELECT id, type, recipient_id, created_by FROM admin_notifications');
    console.log('\n🔔 Notifications in database:');
    notifications.rows.forEach(notif => {
      console.log(`  - ID: ${notif.id}, Type: ${notif.type}, Recipient: ${notif.recipient_id}, Created by: ${notif.created_by}`);
    });
    
  } catch (error) {
    console.error('❌ Error checking user IDs:', error);
  } finally {
    process.exit(0);
  }
}

checkUserIds();
