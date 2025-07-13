const pool = require('./config/database');

async function fixBlogTables() {
  let client;
  try {
    client = await pool.connect();
    console.log('✅ Connected to database');
    
    // Check if blog tables exist
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name LIKE 'blog_%'
      ORDER BY table_name
    `);
    
    console.log('📋 Existing blog tables:', tablesResult.rows);
    
    if (tablesResult.rows.length === 0) {
      console.log('📝 No blog tables found. Creating from scratch...');
      
      // Create blog tables with correct data types
      await client.query(`
        -- Blog categories
        CREATE TABLE IF NOT EXISTS blog_categories (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          slug VARCHAR(255) NOT NULL UNIQUE,
          description TEXT,
          color VARCHAR(50) DEFAULT '#3498db',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Blog posts (with UUID author_id to match directus_users)
        CREATE TABLE IF NOT EXISTS blog_posts (
          id SERIAL PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          slug VARCHAR(255) NOT NULL UNIQUE,
          excerpt TEXT,
          content TEXT NOT NULL,
          featured_image VARCHAR(255),
          status VARCHAR(20) NOT NULL DEFAULT 'draft',
          author_id UUID,  -- Changed to UUID to match directus_users.id
          category_id INTEGER REFERENCES blog_categories(id),
          view_count INTEGER DEFAULT 0,
          is_featured BOOLEAN DEFAULT FALSE,
          tags TEXT[],
          published_at TIMESTAMP WITH TIME ZONE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Blog tags
        CREATE TABLE IF NOT EXISTS blog_tags (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          slug VARCHAR(255) NOT NULL UNIQUE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Blog comments
        CREATE TABLE IF NOT EXISTS blog_comments (
          id SERIAL PRIMARY KEY,
          post_id INTEGER REFERENCES blog_posts(id) ON DELETE CASCADE,
          author_name VARCHAR(255),
          author_email VARCHAR(255),
          content TEXT NOT NULL,
          status VARCHAR(20) NOT NULL DEFAULT 'pending',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        
        -- Blog posts tags junction table
        CREATE TABLE IF NOT EXISTS blog_posts_tags (
          id SERIAL PRIMARY KEY,
          post_id INTEGER REFERENCES blog_posts(id) ON DELETE CASCADE,
          tag_id INTEGER REFERENCES blog_tags(id) ON DELETE CASCADE,
          UNIQUE(post_id, tag_id)
        );
      `);
      
      console.log('✅ Blog tables created successfully');
      
    } else {
      console.log('🔧 Blog tables exist. Checking if author_id needs to be fixed...');
      
      // Check current author_id type
      const columnType = await client.query(`
        SELECT data_type 
        FROM information_schema.columns 
        WHERE table_name = 'blog_posts' AND column_name = 'author_id'
      `);
      
      if (columnType.rows.length > 0) {
        console.log('📊 Current author_id type:', columnType.rows[0].data_type);
        
        if (columnType.rows[0].data_type !== 'uuid') {
          console.log('🔧 Fixing author_id column type...');
          
          // Fix the column type
          await client.query(`
            ALTER TABLE blog_posts 
            ALTER COLUMN author_id TYPE UUID USING author_id::text::uuid
          `);
          
          console.log('✅ author_id column type fixed to UUID');
        } else {
          console.log('✅ author_id column type is already UUID');
        }
      }
    }
    
    // Insert some default categories if none exist
    const categoriesCount = await client.query('SELECT COUNT(*) FROM blog_categories');
    if (parseInt(categoriesCount.rows[0].count) === 0) {
      console.log('📝 Creating default blog categories...');
      
      await client.query(`
        INSERT INTO blog_categories (name, slug, description, color) VALUES
        ('Știri', 'stiri', 'Ultimele știri din lumea teatrului', '#e74c3c'),
        ('Spectacole', 'spectacole', 'Recenzii și prezentări de spectacole', '#3498db'),
        ('Interviuri', 'interviuri', 'Interviuri cu artiști și personalități', '#9b59b6'),
        ('Articole', 'articole', 'Articole de opinie și analize', '#34495e'),
        ('Evenimente', 'evenimente', 'Evenimente și festivaluri de teatru', '#f39c12')
      `);
      
      console.log('✅ Default categories created');
    }
    
    console.log('🎉 Blog setup completed successfully!');
    
  } catch (error) {
    console.error('❌ Error setting up blog tables:', error);
  } finally {
    if (client) {
      client.release();
    }
    await pool.end();
  }
}

fixBlogTables();
