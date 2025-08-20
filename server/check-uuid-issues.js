const pool = require('./config/database');

async function checkUUIDIssues() {
  try {
    console.log('🔍 Checking UUID casting issues...\n');

    // Check notifications table structure  
    console.log('📋 admin_notifications table structure:');
    const notificationsDesc = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'admin_notifications' 
      ORDER BY ordinal_position
    `);
    console.table(notificationsDesc.rows);

    // Check vocabulary_requests table structure
    console.log('\n📋 vocabulary_requests table structure:');
    const vocabDesc = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'vocabulary_requests' 
      ORDER BY ordinal_position
    `);
    console.table(vocabDesc.rows);

    // Check content_approval_requests table structure
    console.log('\n📋 content_approval_requests table structure:');
    const contentDesc = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = 'content_approval_requests' 
      ORDER BY ordinal_position
    `);
    console.table(contentDesc.rows);

    // Check __users table structure (for UUID reference)
    console.log('\n📋 __users table structure (id column):');
    const usersDesc = await pool.query(`
      SELECT column_name, data_type, is_nullable 
      FROM information_schema.columns 
      WHERE table_name = '__users' AND column_name = 'id'
    `);
    console.table(usersDesc.rows);

    // Test a simple join that might be causing issues
    console.log('\n🧪 Testing potential problem queries...\n');

    // Test 1: Check if we can join vocabulary_requests with users
    try {
      const testJoin1 = await pool.query(`
        SELECT vr.id, du.first_name, du.last_name
        FROM vocabulary_requests vr
        LEFT JOIN __users du ON vr.requested_by = du.id
        LIMIT 1
      `);
      console.log('✅ vocabulary_requests JOIN with __users: OK');
    } catch (error) {
      console.log('❌ vocabulary_requests JOIN with __users:', error.message);
    }

    // Test 2: Check if we can join content_approval_requests with users  
    try {
      const testJoin2 = await pool.query(`
        SELECT car.id, du.first_name, du.last_name
        FROM content_approval_requests car
        LEFT JOIN __users du ON car.submitted_by = du.id
        LIMIT 1
      `);
      console.log('✅ content_approval_requests JOIN with __users: OK');
    } catch (error) {
      console.log('❌ content_approval_requests JOIN with __users:', error.message);
    }

    // Test 3: Check admin_notifications recipient_id filtering
    try {
      const testUserId = '123e4567-e89b-12d3-a456-426614174000'; // Sample UUID
      const testNotifications = await pool.query(`
        SELECT COUNT(*) as count
        FROM admin_notifications 
        WHERE (recipient_id IS NULL OR recipient_id::text = $1::text)
      `, [testUserId]);
      console.log('✅ admin_notifications recipient_id filtering: OK');
    } catch (error) {
      console.log('❌ admin_notifications recipient_id filtering:', error.message);
    }

  } catch (error) {
    console.error('❌ Error checking UUID issues:', error);
  } finally {
    process.exit(0);
  }
}

checkUUIDIssues();
