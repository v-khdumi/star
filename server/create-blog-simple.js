const pool = require('./config/database');

async function createBlogTables() {
  console.log('🔄 Creez tabelele pentru blog...');
  
  try {
    // Creez tabelele una câte una, simplu și direct
    
    // 1. Categorii blog
    await pool.query(`
      CREATE TABLE IF NOT EXISTS blog_categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        slug VARCHAR(100) NOT NULL UNIQUE,
        description TEXT,
        color VARCHAR(7) DEFAULT '#3B82F6',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Tabela blog_categories creată');

    // 2. Tag-uri blog
    await pool.query(`
      CREATE TABLE IF NOT EXISTS blog_tags (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        slug VARCHAR(100) NOT NULL UNIQUE,
        color VARCHAR(7) DEFAULT '#6B7280',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Tabela blog_tags creată');

    // 3. Postări blog (fără foreign keys pentru început)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS blog_posts (
        id SERIAL PRIMARY KEY,
        title VARCHAR(500) NOT NULL,
        slug VARCHAR(500) NOT NULL UNIQUE,
        excerpt TEXT,
        content TEXT NOT NULL,
        featured_image_url VARCHAR(500),
        status VARCHAR(20) DEFAULT 'draft',
        is_featured BOOLEAN DEFAULT FALSE,
        author_id INTEGER NOT NULL,
        category_id INTEGER,
        published_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        views_count INTEGER DEFAULT 0,
        meta_title VARCHAR(200),
        meta_description VARCHAR(500)
      )
    `);
    console.log('✅ Tabela blog_posts creată');

    // 4. Relația postări-tag-uri
    await pool.query(`
      CREATE TABLE IF NOT EXISTS blog_post_tags (
        id SERIAL PRIMARY KEY,
        post_id INTEGER NOT NULL,
        tag_id INTEGER NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Tabela blog_post_tags creată');

    // 5. Adaug categoriile default
    await pool.query(`
      INSERT INTO blog_categories (name, slug, description, color) VALUES
      ('Știri', 'stiri', 'Noutăți și anunțuri', '#EF4444'),
      ('Evenimente', 'evenimente', 'Evenimente culturale', '#F59E0B'),
      ('Istorie', 'istorie', 'Istoria teatrului', '#8B5CF6'),
      ('Interviuri', 'interviuri', 'Conversații', '#10B981')
      ON CONFLICT (slug) DO NOTHING
    `);
    console.log('✅ Categorii default adăugate');

    // 6. Adaug tag-urile default
    await pool.query(`
      INSERT INTO blog_tags (name, slug, color) VALUES
      ('Teatru', 'teatru', '#EF4444'),
      ('Muzică', 'muzica', '#F59E0B'),
      ('Operă', 'opera', '#8B5CF6'),
      ('Patrimoniu', 'patrimoniu', '#10B981')
      ON CONFLICT (slug) DO NOTHING
    `);
    console.log('✅ Tag-uri default adăugate');

    console.log('🎉 Toate tabelele pentru blog au fost create cu succes!');
    
  } catch (error) {
    console.error('❌ Eroare la crearea tabelelor:', error.message);
  } finally {
    process.exit();
  }
}

createBlogTables();
