const pool = require('./config/database');

async function testQuery() {
  try {
    const result = await pool.query(`
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as request_count,
        SUM(total_tokens) as total_tokens
      FROM ai_usage
      WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `);
    
    console.log('📊 Daily AI Usage (last 7 days):');
    result.rows.forEach(row => {
      console.log(`${row.date}: ${row.total_tokens} tokens (${row.request_count} requests)`);
    });
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    pool.end();
  }
}

testQuery();
