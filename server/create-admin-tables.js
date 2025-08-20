const pool = require('./config/database');

async function createMissingTables() {
  try {
    console.log('🏗️ Creating missing admin tables...');

    // Create admin_notifications table
    console.log('📋 Creating admin_notifications table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS admin_notifications (
        id SERIAL PRIMARY KEY,
        type VARCHAR(50) NOT NULL DEFAULT 'info',
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'unread',
        priority VARCHAR(20) NOT NULL DEFAULT 'normal',
        recipient_id UUID,
        created_by UUID,
        related_entity_type VARCHAR(50),
        related_entity_id INTEGER,
        read_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Create vocabulary_requests table
    console.log('📋 Creating vocabulary_requests table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS vocabulary_requests (
        id SERIAL PRIMARY KEY,
        entity_type VARCHAR(50) NOT NULL,
        request_type VARCHAR(50) NOT NULL,
        requested_value VARCHAR(255) NOT NULL,
        description TEXT,
        justification TEXT,
        status VARCHAR(20) NOT NULL DEFAULT 'pending',
        requester_id UUID NOT NULL,
        reviewed_by UUID,
        review_notes TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Create content_approval_requests table
    console.log('📋 Creating content_approval_requests table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS content_approval_requests (
        id SERIAL PRIMARY KEY,
        content_type VARCHAR(50) NOT NULL,
        entity_id INTEGER,
        submission_data JSONB NOT NULL,
        submission_notes TEXT,
        is_update BOOLEAN DEFAULT FALSE,
        status VARCHAR(20) NOT NULL DEFAULT 'pending',
        submitter_id UUID NOT NULL,
        reviewed_by UUID,
        review_notes TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Create indexes for better performance
    console.log('📋 Creating indexes...');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_admin_notifications_recipient ON admin_notifications(recipient_id)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_admin_notifications_status ON admin_notifications(status)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_vocabulary_requests_status ON vocabulary_requests(status)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_content_approval_requests_status ON content_approval_requests(status)');

    console.log('✅ All admin tables created successfully!');
    
    // Insert some sample notifications for testing
    console.log('📝 Creating sample notification...');
    await pool.query(`
      INSERT INTO admin_notifications (type, title, message, status, priority)
      VALUES ('info', 'Sistem inițializat', 'Tabelele de administrare au fost create cu succes.', 'unread', 'normal')
      ON CONFLICT DO NOTHING
    `);

    console.log('🎉 Setup complete! Admin tables are ready.');

  } catch (error) {
    console.error('❌ Error creating tables:', error);
  } finally {
    process.exit(0);
  }
}

createMissingTables();
