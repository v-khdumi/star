// Direct database test to compare stats vs content
const pool = require('./server/config/database');

async function compareStatsVsContent() {
  try {
    console.log('🔍 COMPARING STATS VS CONTENT QUERIES');
    console.log('=' .repeat(50));
    
    // Test with a specific institution ID (replace with real one)
    const institutionId = 49; // Teatrul Național Ion Luca Caragiale
    
    console.log(`📍 Testing institution ID: ${institutionId}`);
    console.log('');
    
    // 1. STATISTICS QUERY
    console.log('📊 STATISTICS QUERY:');
    const statsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM __production WHERE institution_id = $1) as productions_count,
        (SELECT COUNT(DISTINCT p.id) 
         FROM __person p 
         JOIN __cast c ON p.id = c.performer_id 
         JOIN __production prod ON c.production_id = prod.id 
         WHERE prod.institution_id = $1) as persons_count,
        (SELECT COUNT(DISTINCT w.id) 
         FROM __work w 
         JOIN __production prod ON w.id = prod.work_id 
         WHERE prod.institution_id = $1) as works_count
    `;
    
    const statsResult = await pool.query(statsQuery, [institutionId]);
    const stats = statsResult.rows[0];
    
    console.log(`Productions: ${stats.productions_count}`);
    console.log(`Persons: ${stats.persons_count}`);
    console.log(`Works: ${stats.works_count}`);
    const statsTotal = parseInt(stats.productions_count) + parseInt(stats.persons_count) + parseInt(stats.works_count);
    console.log(`TOTAL: ${statsTotal}`);
    console.log('');
    
    // 2. CONTENT QUERY (NEW - with UNION instead of UNION ALL)
    console.log('📋 CONTENT QUERY (Fixed with UNION):');
    const contentQuery = `
      (SELECT DISTINCT p.id, p.first_name || ' ' || p.last_name as name, 'person' as type
       FROM __person p
       JOIN __cast c ON p.id = c.performer_id
       JOIN __production prod ON c.production_id = prod.id
       WHERE prod.institution_id = $1)
      UNION
      (SELECT id, title as name, 'production' as type
       FROM __production 
       WHERE institution_id = $1)
      UNION
      (SELECT DISTINCT w.id, w.title as name, 'work' as type
       FROM __work w
       JOIN __production prod ON w.id = prod.work_id
       WHERE prod.institution_id = $1)
      ORDER BY name
    `;
    
    const contentResult = await pool.query(contentQuery, [institutionId]);
    
    const personsInContent = contentResult.rows.filter(r => r.type === 'person').length;
    const productionsInContent = contentResult.rows.filter(r => r.type === 'production').length;
    const worksInContent = contentResult.rows.filter(r => r.type === 'work').length;
    
    console.log(`Persons: ${personsInContent}`);
    console.log(`Productions: ${productionsInContent}`);
    console.log(`Works: ${worksInContent}`);
    console.log(`TOTAL: ${contentResult.rows.length}`);
    console.log('');
    
    // 3. COMPARISON
    console.log('🔎 COMPARISON:');
    console.log(`Statistics Total: ${statsTotal}`);
    console.log(`Content Total: ${contentResult.rows.length}`);
    console.log(`Difference: ${statsTotal - contentResult.rows.length}`);
    console.log('');
    
    // 4. PER TYPE COMPARISON
    console.log('📈 PER TYPE COMPARISON:');
    console.log(`Persons - Stats: ${stats.persons_count}, Content: ${personsInContent}, Match: ${stats.persons_count == personsInContent}`);
    console.log(`Productions - Stats: ${stats.productions_count}, Content: ${productionsInContent}, Match: ${stats.productions_count == productionsInContent}`);
    console.log(`Works - Stats: ${stats.works_count}, Content: ${worksInContent}, Match: ${stats.works_count == worksInContent}`);
    
    if (statsTotal === contentResult.rows.length) {
      console.log('');
      console.log('✅ SUCCESS: Stats and content queries now match!');
    } else {
      console.log('');
      console.log('❌ STILL MISMATCHED: Need further investigation');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await pool.end();
  }
}

compareStatsVsContent();
