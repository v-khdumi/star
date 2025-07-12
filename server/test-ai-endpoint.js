const express = require('express');
const pool = require('./config/database');

async function testAIEndpoint() {
  console.log('🧪 Testing AI daily usage endpoint directly...');
  
  try {
    // Test the daily usage query directly
    const dailyUsageQuery = `
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as request_count,
        SUM(prompt_tokens) as prompt_tokens,
        SUM(completion_tokens) as completion_tokens,
        SUM(total_tokens) as total_tokens
      FROM ai_usage
      WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `;
    
    const result = await pool.query(dailyUsageQuery);
    console.log('📊 Raw database result:', result.rows);
    
    // Create array of last 30 days (including days with no usage)
    const dailyData = [];
    const today = new Date();
    
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayUsage = result.rows.find(row => row.date === dateStr);
      
      dailyData.push({
        date: dateStr,
        day: date.toLocaleDateString('ro-RO', { weekday: 'short' }),
        requestCount: dayUsage ? parseInt(dayUsage.request_count) : 0,
        promptTokens: dayUsage ? parseInt(dayUsage.prompt_tokens) : 0,
        completionTokens: dayUsage ? parseInt(dayUsage.completion_tokens) : 0,
        totalTokens: dayUsage ? parseInt(dayUsage.total_tokens) : 0
      });
    }
    
    console.log('📈 Processed daily data for chart:');
    console.log(JSON.stringify(dailyData.filter(d => d.totalTokens > 0), null, 2));
    
    console.log('\n🎯 Total non-zero days:', dailyData.filter(d => d.totalTokens > 0).length);
    console.log('🎯 Max tokens in a day:', Math.max(...dailyData.map(d => d.totalTokens)));
    
  } catch (error) {
    console.error('❌ Error testing AI endpoint:', error);
  } finally {
    process.exit(0);
  }
}

testAIEndpoint();
