const pool = require('./config/database');

async function checkNotificationsTable() {
  console.log('🔍 Checking admin_notifications table...');
  
  try {
    // First, test connection
    const connectionTest = await pool.query('SELECT NOW()');
    console.log('✅ Database connection OK:', connectionTest.rows[0].now);
    
    // Check if admin_notifications table exists
    const tableExists = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'admin_notifications'
      )
    `);
    
    console.log('admin_notifications table exists:', tableExists.rows[0].exists);
    
    if (!tableExists.rows[0].exists) {
      console.log('🔧 Creating admin_notifications table...');
      await pool.query(`
        CREATE TABLE admin_notifications (
          id SERIAL PRIMARY KEY,
          type VARCHAR(50) NOT NULL,
          title VARCHAR(255) NOT NULL,
          message TEXT,
          user_id UUID REFERENCES __users(id),
          read_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✅ admin_notifications table created');
      
      // Add some test data
      await pool.query(`
        INSERT INTO admin_notifications (type, title, message)
        VALUES 
        ('info', 'System Update', 'System has been updated successfully'),
        ('warning', 'Maintenance', 'Scheduled maintenance on Sunday')
      `);
      console.log('✅ Test notifications added');
    } else {
      // Show existing data
      const notifications = await pool.query('SELECT * FROM admin_notifications ORDER BY created_at DESC LIMIT 5');
      console.log('📊 Recent notifications:', notifications.rows.length);
      notifications.rows.forEach(n => {
        console.log(`  - ${n.type}: ${n.title}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
  
  process.exit(0);
}

checkNotificationsTable();
