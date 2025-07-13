// Script pentru crearea tabelelor de blog - fără dependințe de directus
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: process.env.DB_SSL === 'true'
});

async function createBlogTables() {
  const client = await pool.connect();
  
  try {
    console.log('🔄 Creez tabelele pentru blog...');
    
    // Creez tabela pentru categorii blog
    await client.query(`
      CREATE TABLE IF NOT EXISTS blog_categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        slug VARCHAR(255) NOT NULL UNIQUE,
        description TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Tabela blog_categories creată');

    // Creez tabela pentru postări blog - fără foreign key la directus_users
    await client.query(`
      CREATE TABLE IF NOT EXISTS blog_posts (
        id SERIAL PRIMARY KEY,
        title VARCHAR(500) NOT NULL,
        slug VARCHAR(500) NOT NULL UNIQUE,
        content TEXT NOT NULL,
        excerpt TEXT,
        category_id INTEGER REFERENCES blog_categories(id) ON DELETE SET NULL,
        featured_image VARCHAR(500),
        author_email VARCHAR(255), -- În loc de foreign key
        author_name VARCHAR(255),   -- Nume pentru afișare
        status VARCHAR(50) DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
        is_featured BOOLEAN DEFAULT false,
        published_at TIMESTAMP WITH TIME ZONE,
        tags TEXT[],
        meta_title VARCHAR(255),
        meta_description TEXT,
        view_count INTEGER DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Tabela blog_posts creată');

    // Creez indexuri pentru performanță
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_blog_posts_status ON blog_posts(status);
      CREATE INDEX IF NOT EXISTS idx_blog_posts_published_at ON blog_posts(published_at);
      CREATE INDEX IF NOT EXISTS idx_blog_posts_category_id ON blog_posts(category_id);
      CREATE INDEX IF NOT EXISTS idx_blog_posts_slug ON blog_posts(slug);
      CREATE INDEX IF NOT EXISTS idx_blog_posts_featured ON blog_posts(is_featured);
    `);
    console.log('✅ Indexuri create');

    // Inserez categorii implicite
    await client.query(`
      INSERT INTO blog_categories (name, slug, description) 
      VALUES 
        ('Știri', 'stiri', 'Ultimele știri din lumea teatrală'),
        ('Evenimente', 'evenimente', 'Evenimente și spectacole viitoare'),
        ('Interviuri', 'interviuri', 'Interviuri cu personalități din teatru'),
        ('Recenzii', 'recenzii', 'Recenzii de spectacole')
      ON CONFLICT (slug) DO NOTHING;
    `);
    console.log('✅ Categorii implicite adăugate');

    console.log('🎉 Tabelele pentru blog au fost create cu succes!');

  } catch (error) {
    console.error('❌ Eroare la crearea tabelelor:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

createBlogTables()
  .then(() => {
    console.log('✅ Script finalizat cu succes');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Script eșuat:', error.message);
    process.exit(1);
  });
