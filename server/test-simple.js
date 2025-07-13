const pool = require('./config/database');

async function testConnection() {
  try {
    console.log('Testing database connection...');
    const result = await pool.query('SELECT NOW()');
    console.log('✅ Database connected successfully:', result.rows[0]);
    
    // Test if we can find users
    const userResult = await pool.query('SELECT COUNT(*) FROM directus_users');
    console.log('👥 Users in database:', userResult.rows[0].count);
    
    // Test if blog_posts table exists
    const tableResult = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'blog_posts'
      )
    `);
    console.log('📝 Blog posts table exists:', tableResult.rows[0].exists);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await pool.end();
  }
}

testConnection();
