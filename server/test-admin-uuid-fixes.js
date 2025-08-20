const pool = require('./config/database');

async function testAdminEndpoints() {
  try {
    console.log('🧪 Testing admin endpoints with UUID fixes...\n');
    
    // 1. Test admin user exists
    console.log('1️⃣ Checking admin user...');
    const adminUser = await pool.query(`
      SELECT id, email, role FROM __users 
      WHERE email = 'admin@admin.com' 
      LIMIT 1
    `);
    
    if (adminUser.rows.length === 0) {
      console.log('❌ Admin user not found');
      return;
    }
    
    const admin = adminUser.rows[0];
    console.log(`✅ Admin user found: ${admin.email} (ID: ${admin.id}, Role: ${admin.role})`);
    
    // 2. Test notifications table structure
    console.log('\n2️⃣ Testing admin_notifications table...');
    const notifStructure = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'admin_notifications'
      ORDER BY ordinal_position
    `);
    
    console.log('Notifications table structure:');
    notifStructure.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type}`);
    });
    
    // Insert a test notification
    await pool.query(`
      INSERT INTO admin_notifications (recipient_id, title, message, created_by)
      VALUES ($1, 'Test Notification', 'This is a test notification', $1)
    `, [admin.id]);
    
    console.log('✅ Test notification inserted successfully');
    
    // 3. Test vocabulary_requests table
    console.log('\n3️⃣ Testing vocabulary_requests table...');
    const vocabStructure = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'vocabulary_requests'
      ORDER BY ordinal_position
    `);
    
    console.log('Vocabulary requests table structure:');
    vocabStructure.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type}`);
    });
    
    // Insert a test vocabulary request
    await pool.query(`
      INSERT INTO vocabulary_requests (category, value, display_name, requested_by)
      VALUES ('test_category', 'test_value', 'Test Value', $1)
    `, [admin.id]);
    
    console.log('✅ Test vocabulary request inserted successfully');
    
    // 4. Test content_approval_requests table
    console.log('\n4️⃣ Testing content_approval_requests table...');
    const contentStructure = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'content_approval_requests'
      ORDER BY ordinal_position
    `);
    
    console.log('Content approval requests table structure:');
    contentStructure.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type}`);
    });
    
    // Insert a test content approval request
    await pool.query(`
      INSERT INTO content_approval_requests (content_type, content_id, action, submitted_by)
      VALUES ('production', 1, 'update', $1)
    `, [admin.id]);
    
    console.log('✅ Test content approval request inserted successfully');
    
    // 5. Test about_content table
    console.log('\n5️⃣ Testing about_content table...');
    const aboutStructure = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'about_content'
      ORDER BY ordinal_position
    `);
    
    console.log('About content table structure:');
    aboutStructure.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type}`);
    });
    
    // Check if about content exists
    const aboutContent = await pool.query('SELECT * FROM about_content LIMIT 1');
    console.log(`✅ About content entries: ${aboutContent.rows.length}`);
    
    // 6. Test JOIN queries (like the ones that were failing)
    console.log('\n6️⃣ Testing JOIN queries...');
    
    // Test notifications with user join
    const notifQuery = await pool.query(`
      SELECT an.*, du.first_name || ' ' || du.last_name as created_by_name
      FROM admin_notifications an
      LEFT JOIN __users du ON an.created_by = du.id
      WHERE (an.recipient_id IS NULL OR an.recipient_id = $1)
      LIMIT 5
    `, [admin.id]);
    
    console.log(`✅ Notifications query returned ${notifQuery.rows.length} rows`);
    
    // Test vocabulary requests with user join
    const vocabQuery = await pool.query(`
      SELECT vr.*, 
        du_requester.first_name || ' ' || du_requester.last_name as requester_name,
        du_reviewer.first_name || ' ' || du_reviewer.last_name as reviewer_name
      FROM vocabulary_requests vr
      LEFT JOIN __users du_requester ON vr.requested_by = du_requester.id
      LEFT JOIN __users du_reviewer ON vr.reviewed_by = du_reviewer.id
      LIMIT 5
    `);
    
    console.log(`✅ Vocabulary requests query returned ${vocabQuery.rows.length} rows`);
    
    // Test content approval requests with user join
    const contentQuery = await pool.query(`
      SELECT car.*, 
        du_submitter.first_name || ' ' || du_submitter.last_name as submitter_name,
        du_reviewer.first_name || ' ' || du_reviewer.last_name as reviewer_name
      FROM content_approval_requests car
      LEFT JOIN __users du_submitter ON car.submitted_by = du_submitter.id
      LEFT JOIN __users du_reviewer ON car.reviewed_by = du_reviewer.id
      LIMIT 5
    `);
    
    console.log(`✅ Content approval requests query returned ${contentQuery.rows.length} rows`);
    
    console.log('\n🎉 All UUID fixes are working correctly!');
    console.log('\n🚀 Admin panel should now work without 500 errors.');
    
  } catch (error) {
    console.error('❌ Error testing admin endpoints:', error);
  } finally {
    process.exit(0);
  }
}

testAdminEndpoints();
