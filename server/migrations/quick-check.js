// Script simplificat pentru verificare rapidă producții noi
// Data: 8 noiembrie 2025

require('dotenv').config({ path: '../.env' });
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || '194.102.35.244',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'REDACTED_v2',
  user: process.env.DB_USER || 'REDACTED',
  password: process.env.DB_PASSWORD || 'REDACTED',
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});

console.log('\n🔍 VERIFICARE RAPIDĂ PRODUCȚII NOI\n');
console.log('═'.repeat(70));

async function quickCheck() {
  const client = await pool.connect();
  
  try {
    console.log('✅ Conectat la baza de date!\n');

    // 1. Verificare instituție Replika
    console.log('📍 1. INSTITUȚIE "REPLIKA":');
    console.log('─'.repeat(70));
    const inst = await client.query(`
      SELECT id, name, city, is_active, created_at 
      FROM __institution 
      WHERE name ILIKE '%Replika%' OR name ILIKE '%Replica%'
      ORDER BY id DESC
    `);
    
    if (inst.rows.length > 0) {
      inst.rows.forEach(i => {
        console.log(`   ✅ ID: ${i.id} | ${i.name} | ${i.city} | Active: ${i.is_active}`);
      });
      
      // Producții pentru această instituție
      const instId = inst.rows[0].id;
      const prods = await client.query(`
        SELECT id, title, premiere_date, is_active 
        FROM __production 
        WHERE institution_id = $1
        ORDER BY created_at DESC
        LIMIT 5
      `, [instId]);
      
      console.log(`\n   📽️  Producții asociate (${prods.rows.length}):`);
      if (prods.rows.length > 0) {
        prods.rows.forEach(p => {
          console.log(`      • ID: ${p.id} | ${p.title} | Active: ${p.is_active}`);
        });
      } else {
        console.log('      ❌ Nicio producție găsită!');
      }
    } else {
      console.log('   ❌ Instituția NU există în baza de date!');
    }

    // 2. Ultimele 10 producții
    console.log('\n🆕 2. ULTIMELE 10 PRODUCȚII ADĂUGATE:');
    console.log('─'.repeat(70));
    const recent = await client.query(`
      SELECT 
        p.id,
        p.title,
        i.name as institution_name,
        p.is_active,
        p.created_at::date
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      ORDER BY p.created_at DESC
      LIMIT 10
    `);
    
    recent.rows.forEach((p, idx) => {
      const status = p.is_active ? '✅' : '❌';
      console.log(`   ${idx + 1}. ${status} ${p.title} | ${p.institution_name || 'Fără inst.'} | ${p.created_at}`);
    });

    // 3. Statistici
    console.log('\n📊 3. STATISTICI:');
    console.log('─'.repeat(70));
    const stats = await client.query(`
      SELECT 
        (SELECT COUNT(*) FROM __production) as total_prod,
        (SELECT COUNT(*) FROM __production WHERE is_active = true) as active_prod,
        (SELECT COUNT(*) FROM __institution) as total_inst,
        (SELECT COUNT(*) FROM __institution WHERE is_active != false) as active_inst
    `);
    
    const s = stats.rows[0];
    console.log(`   Producții: ${s.total_prod} total | ${s.active_prod} active | ${s.total_prod - s.active_prod} inactive`);
    console.log(`   Instituții: ${s.total_inst} total | ${s.active_inst} active | ${s.total_inst - s.active_inst} inactive`);

    // 4. Producții inactive recente
    console.log('\n⚠️  4. PRODUCȚII INACTIVE ADĂUGATE ÎN ULTIMELE 30 ZILE:');
    console.log('─'.repeat(70));
    const inactive = await client.query(`
      SELECT 
        p.id,
        p.title,
        i.name as institution_name,
        p.created_at::date
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE p.is_active = false
        AND p.created_at > NOW() - INTERVAL '30 days'
      ORDER BY p.created_at DESC
      LIMIT 10
    `);
    
    if (inactive.rows.length > 0) {
      console.log(`   ⚠️  ATENȚIE: ${inactive.rows.length} producții inactive găsite:`);
      inactive.rows.forEach(p => {
        console.log(`      • ${p.title} | ${p.institution_name} | ${p.created_at}`);
      });
      console.log('\n   💡 Acestea ar putea fi filtrate din listă!');
    } else {
      console.log('   ✅ Nu există producții inactive recente');
    }

    // 5. Căutare "Replika" în titluri
    console.log('\n🔎 5. PRODUCȚII CU "REPLIKA" ÎN TITLU:');
    console.log('─'.repeat(70));
    const search = await client.query(`
      SELECT 
        p.id,
        p.title,
        i.name as institution_name,
        p.is_active
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE p.title ILIKE '%Replika%' OR p.title ILIKE '%Replica%'
      ORDER BY p.created_at DESC
    `);
    
    if (search.rows.length > 0) {
      search.rows.forEach(p => {
        const status = p.is_active ? '✅' : '❌';
        console.log(`   ${status} ID: ${p.id} | ${p.title} | ${p.institution_name}`);
      });
    } else {
      console.log('   ℹ️  Nu s-au găsit producții cu "Replika" în titlu');
    }

    console.log('\n' + '═'.repeat(70));
    console.log('✅ VERIFICARE COMPLETĂ!\n');

  } catch (error) {
    console.error('\n❌ EROARE:', error.message);
    console.error(error.stack);
  } finally {
    client.release();
    await pool.end();
    console.log('🔌 Conexiune închisă.\n');
  }
}

// Rulare
quickCheck().catch(err => {
  console.error('❌ EROARE FATALĂ:', err.message);
  process.exit(1);
});
