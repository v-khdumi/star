const pool = require('./config/database');

async function createMissingTables() {
  console.log('🔧 Starting table creation process...');
  try {
    console.log('🔧 Creating missing tables for admin functionality...');
    
    // Test connection first
    await pool.query('SELECT 1');
    console.log('✅ Database connected successfully');

    // Create admin_notifications table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS admin_notifications (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        message TEXT,
        type VARCHAR(50) DEFAULT 'info',
        recipient_id UUID REFERENCES __users(id),
        created_by UUID REFERENCES __users(id),
        status VARCHAR(20) DEFAULT 'unread',
        read_at TIMESTAMP,
        related_entity_type VARCHAR(100),
        related_entity_id INTEGER,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Created admin_notifications table');

    // Create vocabulary_requests table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS vocabulary_requests (
        id SERIAL PRIMARY KEY,
        entity_type VARCHAR(100) NOT NULL,
        request_type VARCHAR(100) NOT NULL,
        requested_value TEXT NOT NULL,
        context TEXT,
        status VARCHAR(20) DEFAULT 'pending',
        requested_by UUID REFERENCES __users(id),
        reviewed_by UUID REFERENCES __users(id),
        review_notes TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Created vocabulary_requests table');

    // Create content_approval_requests table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS content_approval_requests (
        id SERIAL PRIMARY KEY,
        entity_type VARCHAR(100) NOT NULL,
        entity_id INTEGER,
        action_type VARCHAR(50) NOT NULL,
        content_data JSONB,
        status VARCHAR(20) DEFAULT 'pending',
        requested_by UUID REFERENCES __users(id),
        reviewed_by UUID REFERENCES __users(id),
        review_notes TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
    console.log('✅ Created content_approval_requests table');

    console.log('🎉 All missing tables created successfully!');
    
  } catch (error) {
    console.error('❌ Error creating tables:', error);
  } finally {
    process.exit(0);
  }
}

createMissingTables();
