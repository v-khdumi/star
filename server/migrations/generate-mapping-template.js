/**
 * Script helper pentru a genera mapări din lista de imagini
 * 
 * Listează toate imaginile și generează un template pentru mapare manuală
 */

const axios = require('axios');
const { Pool } = require('pg');

// Configurare
const TOMCAT_BASE_URL = 'http://194.102.35.244:8080';
const TOMCAT_AUTH = {
  username: 'tomcat-performing-arts',
  password: 'REDACTED'
};
const IMAGES_PATH = '/media/d/DATA/';

const pool = new Pool({
  host: '194.102.35.244',
  port: 5432,
  database: 'REDACTED_v2',
  user: 'REDACTED',
  password: 'REDACTED',
  ssl: false
});

/**
 * Listează imaginile din Tomcat
 */
async function listImages() {
  try {
    const response = await axios.get(`${TOMCAT_BASE_URL}${IMAGES_PATH}`, {
      auth: TOMCAT_AUTH,
      timeout: 30000
    });

    const html = response.data;
    const fileRegex = /href="([^"]+\.(jpg|jpeg|png|gif|webp|tif|tiff))"/gi;
    const files = [];
    let match;

    while ((match = fileRegex.exec(html)) !== null) {
      files.push(match[1]);
    }

    return files;
  } catch (error) {
    console.error(`❌ Eroare listare imagini: ${error.message}`);
    return [];
  }
}

/**
 * Obține lista de entități disponibile
 */
async function getAvailableEntities() {
  const client = await pool.connect();
  
  try {
    const entities = {
      productions: [],
      persons: [],
      works: [],
      institutions: []
    };

    // Productions
    const prodResult = await client.query(
      `SELECT id, title, premiere_date FROM __production ORDER BY id LIMIT 100`
    );
    entities.productions = prodResult.rows;

    // Persons
    const personResult = await client.query(
      `SELECT id, first_name, last_name FROM __person ORDER BY id LIMIT 100`
    );
    entities.persons = personResult.rows;

    // Works
    const workResult = await client.query(
      `SELECT id, name_ro, name_original FROM __work ORDER BY id LIMIT 100`
    );
    entities.works = workResult.rows;

    // Institutions
    const instResult = await client.query(
      `SELECT id, name FROM __institution ORDER BY id LIMIT 100`
    );
    entities.institutions = instResult.rows;

    return entities;
  } finally {
    client.release();
  }
}

/**
 * Generează template pentru mapare manuală
 */
async function generateMappingTemplate() {
  console.log('🔍 Analizez imaginile și entitățile...\n');

  try {
    // 1. Listează imaginile
    const images = await listImages();
    console.log(`✅ Găsite ${images.length} imagini\n`);

    if (images.length === 0) {
      console.log('⚠️  Nu s-au găsit imagini.');
      return;
    }

    // 2. Obține entitățile
    console.log('📊 Încarcă entitățile disponibile...');
    const entities = await getAvailableEntities();
    
    console.log(`   - Productions: ${entities.productions.length}`);
    console.log(`   - Persons: ${entities.persons.length}`);
    console.log(`   - Works: ${entities.works.length}`);
    console.log(`   - Institutions: ${entities.institutions.length}\n`);

    // 3. Generează template
    console.log('📝 Generez template pentru mapare...\n');
    console.log('='.repeat(80));
    console.log('// Copiază acest cod în manual-mappings.js');
    console.log('='.repeat(80));
    console.log();
    console.log('const mappings = [');

    // Afișează câteva exemple
    for (let i = 0; i < Math.min(5, images.length); i++) {
      const filename = images[i];
      console.log(`  {`);
      console.log(`    filename: '${filename}',`);
      console.log(`    entityType: 'production', // sau 'person', 'work', 'institution'`);
      console.log(`    entityId: 1, // Înlocuiește cu ID-ul real`);
      console.log(`    metadata: {`);
      console.log(`      title: 'Titlu imagine',`);
      console.log(`      description: 'Descriere',`);
      console.log(`      is_main: false,`);
      console.log(`      display_order: ${i}`);
      console.log(`    }`);
      console.log(`  },`);
    }

    if (images.length > 5) {
      console.log(`  // ... ${images.length - 5} imagini rămase`);
    }

    console.log('];');
    console.log();
    console.log('='.repeat(80));
    console.log();

    // 4. Afișează informații utile
    console.log('📋 ENTITĂȚI DISPONIBILE:\n');
    
    console.log('PRODUCTIONS (top 5):');
    entities.productions.slice(0, 5).forEach(p => {
      console.log(`   ID ${p.id}: ${p.title} (${p.premiere_date || 'N/A'})`);
    });
    console.log();

    console.log('PERSONS (top 5):');
    entities.persons.slice(0, 5).forEach(p => {
      console.log(`   ID ${p.id}: ${p.first_name} ${p.last_name}`);
    });
    console.log();

    console.log('WORKS (top 5):');
    entities.works.slice(0, 5).forEach(w => {
      console.log(`   ID ${w.id}: ${w.name_ro || w.name_original}`);
    });
    console.log();

    console.log('INSTITUTIONS (top 5):');
    entities.institutions.slice(0, 5).forEach(i => {
      console.log(`   ID ${i.id}: ${i.name}`);
    });
    console.log();

    // 5. Salvează lista completă în fișier
    console.log('💾 Salvez lista completă de imagini în images-list.txt...');
    const fs = require('fs').promises;
    await fs.writeFile(
      'images-list.txt',
      images.join('\n'),
      'utf-8'
    );
    console.log('✅ Listă salvată!\n');

    console.log('📖 NEXT STEPS:');
    console.log('   1. Deschide images-list.txt pentru lista completă');
    console.log('   2. Creează manual-mappings.js cu mapările tale');
    console.log('   3. Rulează: node manual-mappings.js\n');

  } catch (error) {
    console.error('❌ Eroare:', error.message);
  } finally {
    await pool.end();
  }
}

// Rulează
if (require.main === module) {
  generateMappingTemplate()
    .then(() => process.exit(0))
    .catch(err => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { generateMappingTemplate, listImages, getAvailableEntities };
