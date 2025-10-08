const { Pool } = require('pg');
const path = require('path');

// Load environment variables from parent directory
require('dotenv').config({ path: path.join(__dirname, '../.env') });

async function createBlogTables() {
  const pool = new Pool({
    host: process.env.DB_HOST || '194.102.35.244',
    user: process.env.DB_USER || 'REDACTED',
    password: process.env.DB_PASSWORD || 'REDACTED',
    database: process.env.DB_NAME || 'REDACTED_v2',
    port: process.env.DB_PORT || 5432,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
  });

  try {
    console.log('🔍 Connecting to database...');
    await pool.query('SELECT NOW()');
    console.log('✅ Connected to REDACTED_v2');

    // Create blog_categories table
    console.log('📝 Creating blog_categories table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS blog_categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        slug VARCHAR(255) NOT NULL UNIQUE,
        description TEXT,
        color VARCHAR(7) DEFAULT '#3B82F6',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ blog_categories table created');

    // Create blog_posts table
    console.log('📝 Creating blog_posts table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS blog_posts (
        id SERIAL PRIMARY KEY,
        title VARCHAR(500) NOT NULL,
        slug VARCHAR(500) NOT NULL UNIQUE,
        excerpt TEXT,
        content TEXT NOT NULL,
        featured_image VARCHAR(500),
        category_id INTEGER REFERENCES blog_categories(id) ON DELETE SET NULL,
        author_id INTEGER REFERENCES __users(id) ON DELETE SET NULL,
        status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
        is_featured BOOLEAN DEFAULT FALSE,
        tags TEXT[],
        view_count INTEGER DEFAULT 0,
        published_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ blog_posts table created');

    // Create blog_post_images table
    console.log('📝 Creating blog_post_images table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS blog_post_images (
        id SERIAL PRIMARY KEY,
        blog_post_id INTEGER NOT NULL REFERENCES blog_posts(id) ON DELETE CASCADE,
        image_id VARCHAR(36) NOT NULL,
        title VARCHAR(255),
        description TEXT,
        rank INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ blog_post_images table created');

    // Create form_fields table
    console.log('📝 Creating form_fields table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS form_fields (
        id SERIAL PRIMARY KEY,
        entity_type VARCHAR(50) NOT NULL,
        field_id VARCHAR(100) NOT NULL,
        label VARCHAR(200) NOT NULL,
        field_type VARCHAR(50) NOT NULL DEFAULT 'text',
        required BOOLEAN DEFAULT FALSE,
        editable BOOLEAN DEFAULT TRUE,
        custom BOOLEAN DEFAULT TRUE,
        options JSONB,
        display_order INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(entity_type, field_id)
      )
    `);
    console.log('✅ form_fields table created');

    // Create form_field_values table
    console.log('📝 Creating form_field_values table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS form_field_values (
        id SERIAL PRIMARY KEY,
        entity_type VARCHAR(50) NOT NULL,
        entity_id INTEGER NOT NULL,
        field_id INTEGER NOT NULL REFERENCES form_fields(id) ON DELETE CASCADE,
        field_value TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(entity_type, entity_id, field_id)
      )
    `);
    console.log('✅ form_field_values table created');

    // Insert default blog category if none exists
    console.log('📝 Adding default blog category...');
    await pool.query(`
      INSERT INTO blog_categories (name, slug, description, color)
      VALUES ('General', 'general', 'Articole generale despre teatru și cultură', '#3B82F6')
      ON CONFLICT (slug) DO NOTHING
    `);
    console.log('✅ Default blog category added');

  // Skip auto-creation of default form fields to prevent recreation after admin deletion
  console.log('⏭️ Skipping default form fields creation - admin should add fields manually through admin panel');
  console.log('📝 Form fields should be managed at: http://localhost:3001/admin/form-fields');
  // The above code was disabled to prevent unwanted recreation of deleted fields

    console.log('🎉 All blog and form field tables created successfully!');

  } catch (error) {
    console.error('❌ Error creating tables:', error);
  } finally {
    await pool.end();
  }
}

createBlogTables();
