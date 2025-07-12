const pool = require('./config/database');

async function checkUserIdType() {
  try {
    // Check directus_users id column type
    const userIdType = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'directus_users' AND column_name = 'id'
    `);
    
    console.log('directus_users.id type:', userIdType.rows);
    
    // Check blog_posts author_id column type
    const authorIdType = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'blog_posts' AND column_name = 'author_id'
    `);
    
    console.log('blog_posts.author_id type:', authorIdType.rows);
    
    // Check if blog_posts table exists
    const blogTablesExist = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name LIKE 'blog_%'
      ORDER BY table_name
    `);
    
    console.log('Blog tables that exist:', blogTablesExist.rows);
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await pool.end();
  }
}

checkUserIdType();
