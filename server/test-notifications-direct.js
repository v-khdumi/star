const pool = require('./config/database');

async function testNotificationsDirectly() {
  try {
    console.log('🧪 Testing notifications query directly...');
    
    // Simulate the exact query from backend with actual user ID
    // First, get a real user ID from database
    const userResult = await pool.query('SELECT id FROM __users WHERE email = $1', ['test@admin.com']);
    if (userResult.rows.length === 0) {
      console.error('❌ Admin user not found!');
      return;
    }
    
    const userId = userResult.rows[0].id;
    console.log(`✅ Using user ID: ${userId} (type: ${typeof userId})`);
    
    // Test the exact query from the endpoint
    const status = 'all';
    let whereClause = 'WHERE (recipient_id IS NULL OR recipient_id = CAST($1 AS uuid))';
    let params = [userId];
    
    if (status !== 'all') {
      whereClause += ` AND status = $${params.length + 1}`;
      params.push(status);
    }
    
    const query = `
      SELECT 
        an.*,
        du.first_name || ' ' || du.last_name as created_by_name,
        du.email as created_by_email
      FROM admin_notifications an
      LEFT JOIN __users du ON CAST(an.created_by AS TEXT) = CAST(du.id AS TEXT)
      ${whereClause}
      ORDER BY 
        CASE WHEN an.status = 'unread' THEN 0 ELSE 1 END,
        CASE an.priority 
          WHEN 'urgent' THEN 0 
          WHEN 'high' THEN 1 
          WHEN 'normal' THEN 2 
          WHEN 'low' THEN 3 
        END,
        an.created_at DESC
      LIMIT 50 OFFSET 0
    `;
    
    console.log('📋 Query:', query);
    console.log('📋 Params:', params);
    
    const result = await pool.query(query, params);
    console.log(`✅ Query executed successfully! Found ${result.rows.length} notifications`);
    
    result.rows.forEach((row, index) => {
      console.log(`  ${index + 1}. ID: ${row.id}, Type: ${row.type}, Status: ${row.status}, Message: ${row.message ? row.message.substring(0, 50) : 'NULL'}...`);
    });
    
    // Test counts query
    const countsQuery = `
      SELECT 
        status,
        COUNT(*) as count
      FROM admin_notifications 
      WHERE (recipient_id IS NULL OR recipient_id = CAST($1 AS uuid))
      GROUP BY status
    `;
    
    const countsResult = await pool.query(countsQuery, [userId]);
    console.log('\n📊 Status counts:');
    countsResult.rows.forEach(row => {
      console.log(`  - ${row.status}: ${row.count}`);
    });
    
  } catch (error) {
    console.error('❌ Error testing notifications:', error);
    console.error('Stack trace:', error.stack);
  } finally {
    process.exit(0);
  }
}

testNotificationsDirectly();
