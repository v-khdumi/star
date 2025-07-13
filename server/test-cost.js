const pool = require('./config/database');

async function calculateCost() {
  try {
    // Get current month usage
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format
    
    const usageQuery = `
      SELECT 
        model,
        SUM(prompt_tokens) as prompt_tokens,
        SUM(completion_tokens) as completion_tokens,
        SUM(total_tokens) as total_tokens
      FROM ai_usage
      WHERE created_at >= $1::date
      AND created_at < ($1::date + interval '1 month')
      GROUP BY model
    `;
    
    const usageResult = await pool.query(usageQuery, [currentMonth + '-01']);
    
    console.log('📊 Current month usage:', usageResult.rows);
    
    // Azure OpenAI pricing (per 1K tokens) - GPT-4.1-nano prices
    const pricing = {
      'gpt-4': { prompt: 0.03, completion: 0.06 },
      'gpt-4o': { prompt: 0.005, completion: 0.015 },
      'gpt-4o-mini': { prompt: 0.00015, completion: 0.0006 },
      'gpt-4.1-nano': { prompt: 0.0001, completion: 0.0004 }, // Input: $0.10/1M = $0.0001/1K, Output: $0.40/1M = $0.0004/1K
      'gpt-3.5-turbo': { prompt: 0.0015, completion: 0.002 }
    };
    
    let totalPromptCost = 0;
    let totalCompletionCost = 0;
    
    for (const row of usageResult.rows) {
      const modelPricing = pricing[row.model] || pricing['gpt-4.1-nano']; // Use GPT-4.1-nano as fallback
      const promptTokens = parseInt(row.prompt_tokens) || 0;
      const completionTokens = parseInt(row.completion_tokens) || 0;
      
      const promptCost = (promptTokens / 1000) * modelPricing.prompt;
      const completionCost = (completionTokens / 1000) * modelPricing.completion;
      
      console.log(`💰 Model ${row.model}:`);
      console.log(`   Prompt tokens: ${promptTokens} = $${promptCost.toFixed(6)}`);
      console.log(`   Completion tokens: ${completionTokens} = $${completionCost.toFixed(6)}`);
      
      totalPromptCost += promptCost;
      totalCompletionCost += completionCost;
    }
    
    const totalCost = totalPromptCost + totalCompletionCost;
    
    console.log('\n💵 TOTAL COSTS:');
    console.log(`   Prompt cost: $${totalPromptCost.toFixed(6)}`);
    console.log(`   Completion cost: $${totalCompletionCost.toFixed(6)}`);
    console.log(`   Total cost: $${totalCost.toFixed(6)}`);
    
  } catch (error) {
    console.error('❌ Error calculating cost:', error);
  } finally {
    pool.end();
  }
}

calculateCost();
