const pool = require('./config/database');

async function checkNotificationsStructure() {
  try {
    console.log('🔍 Checking notifications-related tables...');
    
    // Check admin_notifications structure
    console.log('\n📋 admin_notifications table structure:');
    const adminNotifications = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'admin_notifications'
      ORDER BY ordinal_position
    `);
    adminNotifications.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });
    
    // Check content_approval_requests structure
    console.log('\n📋 content_approval_requests table structure:');
    const approvalRequests = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'content_approval_requests'
      ORDER BY ordinal_position
    `);
    approvalRequests.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });
    
    // Check vocabulary_requests structure
    console.log('\n📋 vocabulary_requests table structure:');
    const vocabRequests = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'vocabulary_requests'
      ORDER BY ordinal_position
    `);
    vocabRequests.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
    });
    
    // Check sample data
    console.log('\n🔍 Sample data from tables:');
    
    const adminNotifCount = await pool.query('SELECT COUNT(*) as count FROM admin_notifications');
    console.log(`Admin notifications count: ${adminNotifCount.rows[0].count}`);
    
    const approvalCount = await pool.query('SELECT COUNT(*) as count FROM content_approval_requests');
    console.log(`Content approval requests count: ${approvalCount.rows[0].count}`);
    
    const vocabCount = await pool.query('SELECT COUNT(*) as count FROM vocabulary_requests');
    console.log(`Vocabulary requests count: ${vocabCount.rows[0].count}`);
    
  } catch (error) {
    console.error('❌ Error checking notifications structure:', error);
  } finally {
    process.exit(0);
  }
}

checkNotificationsStructure();
