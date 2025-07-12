const pool = require('./config/database');

async function debugContentDiscrepancy() {
  try {
    console.log('🔍 DEBUGGING CONTENT DISCREPANCY');
    console.log('=' .repeat(50));
    
    // Let's check for a specific institution ID - replace with actual moderator institution
    // You can get this from the auth/me endpoint for your moderator user
    const institutionId = process.argv[2];
    
    if (!institutionId) {
      console.log('❌ Please provide institution ID as argument: node debug-content-discrepancy.js <institution_id>');
      process.exit(1);
    }
    
    console.log(`📍 Checking for institution ID: ${institutionId}`);
    console.log('');
    
    // 1. STATISTICS QUERIES (what the dashboard shows)
    console.log('📊 STATISTICS QUERIES:');
    console.log('-'.repeat(30));
    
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
    console.log(`TOTAL: ${parseInt(stats.productions_count) + parseInt(stats.persons_count) + parseInt(stats.works_count)}`);
    console.log('');
    
    // 2. CONTENT QUERY (what the content section shows)
    console.log('📋 CONTENT QUERY (Unlimited):');
    console.log('-'.repeat(30));
    
    const contentQuery = `
      (SELECT DISTINCT p.id, p.first_name || ' ' || p.last_name as name, 'person' as type
       FROM __person p
       JOIN __cast c ON p.id = c.performer_id
       JOIN __production prod ON c.production_id = prod.id
       WHERE prod.institution_id = $1)
      UNION ALL
      (SELECT id, title as name, 'production' as type
       FROM __production 
       WHERE institution_id = $1)
      UNION ALL
      (SELECT DISTINCT w.id, w.title as name, 'work' as type
       FROM __work w
       JOIN __production prod ON w.id = prod.work_id
       WHERE prod.institution_id = $1)
      ORDER BY name
    `;
    
    const contentResult = await pool.query(contentQuery, [institutionId]);
    
    // Count by type
    const personsInContent = contentResult.rows.filter(r => r.type === 'person').length;
    const productionsInContent = contentResult.rows.filter(r => r.type === 'production').length;
    const worksInContent = contentResult.rows.filter(r => r.type === 'work').length;
    
    console.log(`Persons in content: ${personsInContent}`);
    console.log(`Productions in content: ${productionsInContent}`);
    console.log(`Works in content: ${worksInContent}`);
    console.log(`TOTAL in content: ${contentResult.rows.length}`);
    console.log('');
    
    // 3. COMPARISON
    console.log('🔎 COMPARISON:');
    console.log('-'.repeat(30));
    console.log(`Statistics Total: ${parseInt(stats.productions_count) + parseInt(stats.persons_count) + parseInt(stats.works_count)}`);
    console.log(`Content Total: ${contentResult.rows.length}`);
    console.log(`Difference: ${(parseInt(stats.productions_count) + parseInt(stats.persons_count) + parseInt(stats.works_count)) - contentResult.rows.length}`);
    console.log('');
    
    // Check for differences per type
    console.log('📈 PER TYPE DIFFERENCES:');
    console.log('-'.repeat(30));
    console.log(`Persons - Stats: ${stats.persons_count}, Content: ${personsInContent}, Diff: ${parseInt(stats.persons_count) - personsInContent}`);
    console.log(`Productions - Stats: ${stats.productions_count}, Content: ${productionsInContent}, Diff: ${parseInt(stats.productions_count) - productionsInContent}`);
    console.log(`Works - Stats: ${stats.works_count}, Content: ${worksInContent}, Diff: ${parseInt(stats.works_count) - worksInContent}`);
    
    // 4. Let's check if there are any NULL names causing issues
    console.log('');
    console.log('🔍 CHECKING FOR NULL NAMES:');
    console.log('-'.repeat(30));
    
    const nullCheckQuery = `
      SELECT 'person' as type, COUNT(*) as null_count
      FROM __person p
      JOIN __cast c ON p.id = c.performer_id
      JOIN __production prod ON c.production_id = prod.id
      WHERE prod.institution_id = $1 AND (p.first_name IS NULL OR p.last_name IS NULL)
      UNION ALL
      SELECT 'production' as type, COUNT(*) as null_count
      FROM __production 
      WHERE institution_id = $1 AND title IS NULL
      UNION ALL
      SELECT 'work' as type, COUNT(*) as null_count
      FROM __work w
      JOIN __production prod ON w.id = prod.work_id
      WHERE prod.institution_id = $1 AND w.title IS NULL
    `;
    
    const nullResult = await pool.query(nullCheckQuery, [institutionId]);
    nullResult.rows.forEach(row => {
      console.log(`${row.type}: ${row.null_count} items with NULL names`);
    });
    
  } catch (error) {
    console.error('❌ Error during debug:', error);
  } finally {
    await pool.end();
  }
}

debugContentDiscrepancy();
