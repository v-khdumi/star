const pool = require('./config/database');

async function checkBlogStructure() {
  try {
    console.log('=== Checking blog_posts table structure ===');      
    const tableInfo = await pool.query('SELECT * FROM information_schema.columns WHERE table_name = $1 ORDER BY ordinal_position', ['blog_posts']);
    console.log('Columns:', tableInfo.rows.map(r => ({ name: r.column_name, type: r.data_type, nullable: r.is_nullable })));

    console.log('\n=== Checking actual data in blog_posts ===');    
    const posts = await pool.query('SELECT id, title, slug, status, author_id, created_at FROM blog_posts ORDER BY created_at DESC');        
    console.log('Posts found:', posts.rows.length);
    posts.rows.forEach((post, i) => {
      console.log(`Post ${i+1}:`, {
        id: post.id,
        title: post.title,
        slug: post.slug,
        status: post.status,
        author_id: post.author_id,
        author_id_type: typeof post.author_id,
        created_at: post.created_at
      });
    });

    console.log('\n=== Checking users table ===');
    const users = await pool.query('SELECT id, email, first_name, last_name FROM __users ORDER BY created_at DESC LIMIT 3');
    console.log('Users found:', users.rows.length);
    users.rows.forEach((user, i) => {
      console.log(`User ${i+1}:`, {
        id: user.id,
        id_type: typeof user.id,
        email: user.email,
        name: user.first_name + ' ' + user.last_name
      });
    });

    console.log('\n=== Testing the admin query manually ===');
    const adminQuery = `
      SELECT bp.id, bp.title, bp.slug, bp.excerpt, bp.content, bp.featured_image,
             bp.status, bp.is_featured, bp.tags, bp.created_at, bp.published_at,
             bp.view_count, bp.author_id,
             bc.id as category_id, bc.name as category_name, bc.slug as category_slug,
             bc.color as category_color,
             u.first_name || ' ' || u.last_name as author_name       
      FROM blog_posts bp
      LEFT JOIN blog_categories bc ON bp.category_id = bc.id
      LEFT JOIN __users u ON bp.author_id::text = u.id::text
      WHERE 1=1
      ORDER BY bp.created_at DESC
      LIMIT 10 OFFSET 0
    `;

    const adminResult = await pool.query(adminQuery);
    console.log('Admin query result:', adminResult.rows.length, 'posts found');
    if (adminResult.rows.length > 0) {
      console.log('First post:', adminResult.rows[0]);
    }

    console.log('\n=== Testing simpler query without joins ===');
    const simpleQuery = 'SELECT * FROM blog_posts ORDER BY created_at DESC';
    const simpleResult = await pool.query(simpleQuery);
    console.log('Simple query result:', simpleResult.rows.length, 'posts found');

    console.log('\n=== Testing join compatibility ===');
    // Test the join conditions separately
    const joinTest = await pool.query(`
      SELECT bp.author_id, bp.author_id::text as author_id_text, u.id, u.id::text as user_id_text
      FROM blog_posts bp, __users u
      WHERE bp.author_id::text = u.id::text
      LIMIT 5
    `);
    console.log('Join test result:', joinTest.rows.length, 'matches found');
    if (joinTest.rows.length > 0) {
      console.log('Sample join match:', joinTest.rows[0]);
    }

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkBlogStructure();
