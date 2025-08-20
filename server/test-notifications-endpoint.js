const pool = require('./config/database');

async function testNotificationsEndpoint() {
  try {
    console.log('🔍 Testing notifications endpoint by checking table data...');
    
    // Check if admin_notifications table exists and has data
    const tableExists = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'admin_notifications'
      )
    `);
    
    console.log('✅ admin_notifications table exists:', tableExists.rows[0].exists);
    
    if (tableExists.rows[0].exists) {
      // Get table structure
      const structure = await pool.query(`
        SELECT column_name, data_type, is_nullable 
        FROM information_schema.columns 
        WHERE table_name = 'admin_notifications'
        ORDER BY ordinal_position
      `);
      
      console.log('\n📋 Table structure:');
      structure.rows.forEach(col => {
        console.log(`  - ${col.column_name}: ${col.data_type} (nullable: ${col.is_nullable})`);
      });
      
      // Count records
      const countResult = await pool.query('SELECT COUNT(*) as total FROM admin_notifications');
      console.log(`\n📊 Total notifications: ${countResult.rows[0].total}`);
      
      // Get sample data
      const sampleData = await pool.query('SELECT * FROM admin_notifications LIMIT 3');
      console.log('\n🔍 Sample notifications:');
      sampleData.rows.forEach((row, index) => {
        console.log(`  ${index + 1}. ID: ${row.id}, Type: ${row.type}, Message: ${row.message ? row.message.substring(0, 50) + '...' : 'NULL'}`);
      });
      
      // Test the query used by the endpoint
      const testUserId = 1; // Admin user ID
      const testQuery = `
        SELECT 
          an.*,
          du.first_name || ' ' || du.last_name as created_by_name,
          du.email as created_by_email
        FROM admin_notifications an
        LEFT JOIN __users du ON CAST(an.created_by AS TEXT) = CAST(du.id AS TEXT)
        WHERE (recipient_id IS NULL OR recipient_id = $1)
        ORDER BY 
          CASE WHEN an.status = 'unread' THEN 0 ELSE 1 END,
          CASE an.priority 
            WHEN 'urgent' THEN 0 
            WHEN 'high' THEN 1 
            WHEN 'normal' THEN 2 
            WHEN 'low' THEN 3 
          END,
          an.created_at DESC
        LIMIT 20 OFFSET 0
      `;
      
      console.log('\n🧪 Testing endpoint query...');
      const queryResult = await pool.query(testQuery, [testUserId]);
      console.log(`Query returned ${queryResult.rows.length} rows`);
      
      queryResult.rows.slice(0, 2).forEach((row, index) => {
        console.log(`  ${index + 1}. ${row.type}: ${row.message ? row.message.substring(0, 100) : 'NULL'}...`);
      });
      
    } else {
      console.log('❌ admin_notifications table does not exist!');
    }
    
  } catch (error) {
    console.error('❌ Error testing notifications:', error);
  } finally {
    process.exit(0);
  }
}

testNotificationsEndpoint();
