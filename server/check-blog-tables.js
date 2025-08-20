const pool = require('./config/database');

(async () => {
  try {
    // Check if blog_posts table exists
    const tableExists = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'blog_posts'
      );
    `);
    console.log('blog_posts table exists:', tableExists.rows[0].exists);
    
    if (tableExists.rows[0].exists) {
      // Get blog_posts table schema
      const result = await pool.query(`
        SELECT table_name, column_name, data_type, is_nullable
        FROM information_schema.columns 
        WHERE table_name = 'blog_posts'
        ORDER BY ordinal_position;
      `);
      console.log('blog_posts table schema:');
      console.table(result.rows);
      
      // Check existing posts
      const postsCount = await pool.query('SELECT COUNT(*) as count FROM blog_posts');
      console.log('Number of posts in blog_posts:', postsCount.rows[0].count);
      
      // Show sample posts
      const samplePosts = await pool.query(`
        SELECT id, title, slug, status, created_at, published_at 
        FROM blog_posts 
        ORDER BY created_at DESC 
        LIMIT 5
      `);
      console.log('Sample posts:');
      console.table(samplePosts.rows);
    }
    
    // Check blog_categories table
    const categoriesExists = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'blog_categories'
      );
    `);
    console.log('blog_categories table exists:', categoriesExists.rows[0].exists);
    
    if (categoriesExists.rows[0].exists) {
      const categoriesResult = await pool.query(`
        SELECT table_name, column_name, data_type, is_nullable
        FROM information_schema.columns 
        WHERE table_name = 'blog_categories'
        ORDER BY ordinal_position;
      `);
      console.log('blog_categories table schema:');
      console.table(categoriesResult.rows);
    }
    
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('Error checking blog tables:', error);
    process.exit(1);
  }
})();
