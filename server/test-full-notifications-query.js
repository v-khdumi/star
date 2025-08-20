const pool = require('./config/database');

async function testFullNotificationsQuery() {
  try {
    console.log('🔍 Testing full notifications query...');
    
    const query = `
      SELECT an.*, 
             du.first_name || ' ' || du.last_name as created_by_name, 
             du.email as created_by_email 
      FROM admin_notifications an 
      LEFT JOIN __users du ON an.created_by = du.id 
      WHERE (recipient_id IS NULL OR recipient_id = $1) 
      ORDER BY an.priority DESC, an.created_at DESC 
      LIMIT 5
    `;
    
    const result = await pool.query(query, [1]);
    
    console.log('✅ Full query test success:', result.rows.length, 'rows');
    
    if (result.rows.length > 0) {
      console.log('📋 Sample row structure:', Object.keys(result.rows[0]));
    }
    
    // Test the counts query too
    const countsQuery = `
      SELECT 
        status,
        COUNT(*) as count
      FROM admin_notifications 
      WHERE (recipient_id IS NULL OR recipient_id = $1)
      GROUP BY status
    `;
    
    const countsResult = await pool.query(countsQuery, [1]);
    console.log('✅ Counts query test success:', countsResult.rows.length, 'status groups');
    
    console.log('🎉 All notification queries working correctly!');
    
  } catch (error) {
    console.error('❌ Full query test error:', error.message);
  } finally {
    process.exit(0);
  }
}

testFullNotificationsQuery();
