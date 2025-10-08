const { Pool } = require('pg');
require('dotenv').config();

// Configurare pentru baza de date originală
const originalPool = new Pool({
  host: 'kha.postgres.database.azure.com',
  port: 5432,
  database: 'REDACTED',
  user: 'aadmin',
  password: 'REDACTED',
  ssl: { rejectUnauthorized: false }
});

// Configurare pentru baza de date nouă
const newPool = new Pool({
  host: 'kha.postgres.database.azure.com',
  port: 5432,
  database: 'REDACTED2',
  user: 'aadmin',
  password: 'REDACTED',
  ssl: { rejectUnauthorized: false }
});

async function copyData() {
  console.log('🔄 Începere copierea datelor din REDACTED în REDACTED2...');
  
  try {
    // Lista tabelelor în ordine de dependență
    const tables = [
      '__authority',
      '__country', 
      '__language',
      '__institution_type',
      '__production_category',
      '__production_genre',
      '__production_type',
      '__work_category',
      '__performance_type',
      '__person',
      '__work',
      '__production',
      '__cast',
      '__performance',
      '__person_performance',
      '__person_reference',
      '__person_variant',
      '__person_image',
      '__production_article',
      '__production_image',
      '__production_reference',
      '__production_video',
      '__stage_play',
      '__user',
      '__user_authority',
      '__work_performance',
      '__hall',
      '__institution_image'
    ];
    
    for (const table of tables) {
      try {
        console.log(`📋 Copierea tabelei ${table}...`);
        
        // Verifică dacă tabela există în baza originală
        const checkResult = await originalPool.query(`
          SELECT COUNT(*) FROM information_schema.tables 
          WHERE table_name = $1 AND table_schema = 'public'
        `, [table]);
        
        if (checkResult.rows[0].count === '0') {
          console.log(`⏩ Tabela ${table} nu există în baza originală, sărim peste ea`);
          continue;
        }
        
        // Obține datele din tabela originală
        const data = await originalPool.query(`SELECT * FROM ${table}`);
        
        if (data.rows.length === 0) {
          console.log(`⚪ Tabela ${table}: 0 înregistrări`);
          continue;
        }
        
        // Șterge datele existente din tabela nouă
        await newPool.query(`TRUNCATE TABLE ${table} CASCADE`);
        
        // Construiește query-ul de INSERT
        if (data.rows.length > 0) {
          const columns = Object.keys(data.rows[0]);
          const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
          const columnNames = columns.join(', ');
          
          // Insert în batches pentru performanță
          const batchSize = 1000;
          for (let i = 0; i < data.rows.length; i += batchSize) {
            const batch = data.rows.slice(i, i + batchSize);
            for (const row of batch) {
              const values = columns.map(col => row[col]);
              await newPool.query(
                `INSERT INTO ${table} (${columnNames}) VALUES (${placeholders})`,
                values
              );
            }
          }
        }
        
        console.log(`✅ Tabela ${table}: ${data.rows.length.toLocaleString()} înregistrări copiate`);
        
      } catch (tableError) {
        console.error(`❌ Eroare la copierea tabelei ${table}:`, tableError.message);
      }
    }
    
    // Verificare finală
    const productionCount = await newPool.query('SELECT COUNT(*) FROM __production');
    console.log(`\n🎯 REZULTAT FINAL: ${productionCount.rows[0].count} producții în REDACTED2`);
    
  } catch (error) {
    console.error('❌ Eroare generală:', error.message);
  } finally {
    await originalPool.end();
    await newPool.end();
  }
}

copyData();
