const pool = require('./config/database');

async function fixUuidIssues() {
  try {
    console.log('🔧 Starting UUID issues fix...');
    
    // 1. Fix admin_notifications table
    console.log('📋 Fixing admin_notifications table...');
    
    // Drop and recreate with INTEGER types
    await pool.query('DROP TABLE IF EXISTS admin_notifications CASCADE');
    
    await pool.query(`
      CREATE TABLE admin_notifications (
        id SERIAL PRIMARY KEY,
        recipient_id INTEGER REFERENCES __users(id),
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        type VARCHAR(50) DEFAULT 'info',
        status VARCHAR(20) DEFAULT 'unread',
        created_at TIMESTAMP DEFAULT NOW(),
        created_by INTEGER REFERENCES __users(id),
        data JSONB
      )
    `);
    
    console.log('✅ admin_notifications table recreated with INTEGER references');
    
    // 2. Fix vocabulary_requests table
    console.log('📋 Fixing vocabulary_requests table...');
    
    await pool.query('DROP TABLE IF EXISTS vocabulary_requests CASCADE');
    
    await pool.query(`
      CREATE TABLE vocabulary_requests (
        id SERIAL PRIMARY KEY,
        category VARCHAR(100) NOT NULL,
        value VARCHAR(255) NOT NULL,
        display_name VARCHAR(255),
        description TEXT,
        status VARCHAR(20) DEFAULT 'pending',
        requested_by INTEGER REFERENCES __users(id),
        reviewed_by INTEGER REFERENCES __users(id),
        review_notes TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        approved_at TIMESTAMP,
        institution_id INTEGER REFERENCES __institution(id)
      )
    `);
    
    console.log('✅ vocabulary_requests table recreated with INTEGER references');
    
    // 3. Fix content_approval_requests table
    console.log('📋 Fixing content_approval_requests table...');
    
    await pool.query('DROP TABLE IF EXISTS content_approval_requests CASCADE');
    
    await pool.query(`
      CREATE TABLE content_approval_requests (
        id SERIAL PRIMARY KEY,
        content_type VARCHAR(50) NOT NULL,
        content_id INTEGER NOT NULL,
        action VARCHAR(20) NOT NULL,
        status VARCHAR(20) DEFAULT 'pending',
        submitted_by INTEGER REFERENCES __users(id),
        reviewed_by INTEGER REFERENCES __users(id),
        review_notes TEXT,
        content_data JSONB,
        created_at TIMESTAMP DEFAULT NOW(),
        approved_at TIMESTAMP
      )
    `);
    
    console.log('✅ content_approval_requests table recreated with INTEGER references');
    
    // 4. Fix about_content table (if it doesn't exist, create it)
    console.log('📋 Ensuring about_content table exists...');
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS about_content (
        id SERIAL PRIMARY KEY,
        content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW(),
        updated_by INTEGER REFERENCES __users(id)
      )
    `);
    
    console.log('✅ about_content table ensured with INTEGER reference');
    
    // 5. Insert default about content if empty
    const aboutContentCount = await pool.query('SELECT COUNT(*) FROM about_content');
    if (parseInt(aboutContentCount.rows[0].count) === 0) {
      await pool.query(`
        INSERT INTO about_content (content) 
        VALUES ('Bun venit la platforma STAR - Sistem de Teatre și Arte Performative din România.')
      `);
      console.log('✅ Default about content inserted');
    }
    
    console.log('🎉 All UUID issues fixed successfully!');
    
  } catch (error) {
    console.error('❌ Error fixing UUID issues:', error);
  } finally {
    process.exit(0);
  }
}

fixUuidIssues();
