const pool = require('./config/database');

async function checkBlogPost() {
  try {
    const result = await pool.query('SELECT id, title, status, published_at FROM blog_posts WHERE slug = $1', ['bla-bla-bla']);
    console.log('Blog post status:', result.rows[0]);
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkBlogPost();
