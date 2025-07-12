const pool = require('./config/database');

async function checkBlogPostDetails() {
  try {
    console.log('🔍 Checking blog post details...');
    
    const result = await pool.query(`
      SELECT bp.*, 
             bc.name as category_name,
             u.first_name || ' ' || u.last_name as author_name
      FROM blog_posts bp
      LEFT JOIN blog_categories bc ON bp.category_id = bc.id  
      LEFT JOIN directus_users u ON bp.author_id::text = u.id::text
      WHERE bp.slug = $1
    `, ['bla-bla-bla']);
    
    if (result.rows.length > 0) {
      const post = result.rows[0];
      console.log('📄 Post details:');
      console.log('- Title:', post.title);
      console.log('- Status:', post.status);
      console.log('- Featured Image:', post.featured_image || '(none)');
      console.log('- Author:', post.author_name);
      console.log('- Published At:', post.published_at);
      console.log('- Content length:', post.content ? post.content.length : 0, 'characters');
    } else {
      console.log('❌ No post found with slug "bla-bla-bla"');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkBlogPostDetails();
