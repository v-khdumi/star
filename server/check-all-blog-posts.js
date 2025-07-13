const pool = require('./config/database');

async function checkAllBlogPosts() {
  try {
    const result = await pool.query('SELECT id, title, status, published_at, slug FROM blog_posts ORDER BY created_at DESC');
    console.log('All blog posts:');
    result.rows.forEach(post => {
      console.log(`- ${post.title} (${post.slug}) - Status: ${post.status} - Published: ${post.published_at}`);
    });
    
    console.log('\nTotal posts:', result.rows.length);
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkAllBlogPosts();
