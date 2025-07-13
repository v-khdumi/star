const pool = require('./config/database');

async function debugAdminBlogQuery() {
  try {
    console.log('🔍 Testing admin blog query...');
    
    // Simulate the exact query from admin route
    let whereClause = '1=1';
    const params = [];
    let paramCount = 0;
    
    console.log('📝 WhereClause:', whereClause);
    console.log('📝 Params:', params);
    
    const result = await pool.query(`
      SELECT bp.id, bp.title, bp.slug, bp.excerpt, bp.status, 
             bp.is_featured, bp.view_count, bp.published_at, 
             bp.created_at, bp.updated_at, bp.tags,
             bc.name as category_name, bc.color as category_color,
             u.first_name || ' ' || u.last_name as author_name
      FROM blog_posts bp
      LEFT JOIN blog_categories bc ON bp.category_id = bc.id
      LEFT JOIN directus_users u ON bp.author_id::text = u.id::text
      WHERE ${whereClause}
      ORDER BY bp.created_at DESC
      LIMIT 10 OFFSET 0
    `, params);
    
    console.log('✅ Query result:', result.rows.length, 'rows');
    result.rows.forEach(post => {
      console.log(`- ${post.title} (${post.status}) by ${post.author_name}`);
    });
    
    // Test count query
    const countResult = await pool.query(`
      SELECT COUNT(*) as total
      FROM blog_posts bp
      WHERE ${whereClause}
    `, params);
    
    console.log('📊 Total count:', countResult.rows[0].total);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

debugAdminBlogQuery();
