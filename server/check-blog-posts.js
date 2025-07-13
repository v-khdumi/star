const pool = require('./config/database');

async function checkBlogPosts() {
  try {
    console.log('🔍 Checking all blog posts...');
    
    const result = await pool.query(`
      SELECT bp.id, bp.title, bp.status, bp.published_at, bp.created_at,
             bp.author_id, u.first_name || ' ' || u.last_name as author_name
      FROM blog_posts bp
      LEFT JOIN directus_users u ON bp.author_id::text = u.id::text
      ORDER BY bp.created_at DESC
    `);
    
    console.log(`\n📊 Found ${result.rows.length} blog posts:`);
    result.rows.forEach((post, index) => {
      console.log(`\n${index + 1}. "${post.title}"`);
      console.log(`   ID: ${post.id}`);
      console.log(`   Status: ${post.status}`);
      console.log(`   Author: ${post.author_name || 'Unknown'} (${post.author_id})`);
      console.log(`   Created: ${post.created_at}`);
      console.log(`   Published: ${post.published_at || 'Not published'}`);
    });
    
    // Check categories
    const categoriesResult = await pool.query('SELECT * FROM blog_categories ORDER BY name');
    console.log(`\n📂 Found ${categoriesResult.rows.length} blog categories:`);
    categoriesResult.rows.forEach(cat => {
      console.log(`   - ${cat.name} (${cat.slug})`);
    });
    
  } catch (error) {
    console.error('❌ Error checking blog posts:', error);
  } finally {
    process.exit(0);
  }
}

checkBlogPosts();
