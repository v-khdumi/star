/**
 * Script pentru analiza imaginilor din serverul Tomcat vechi
 * și pregătirea migrării lor în PostgreSQL REDACTED_v2
 * 
 * Server: 194.102.35.244:32122
 * User: padure
 * Directory imagini: /media/d/DATA/
 * 
 * Target DB: PostgreSQL REDACTED_v2
 */

const fs = require('fs');
const path = require('path');
const { Client } = require('ssh2');
const { Client: PgClient } = require('pg');

// Configurare conexiune SSH la server
const SSH_CONFIG = {
  host: '194.102.35.244',
  port: 32122,
  username: 'padure',
  password: 'REDACTED',
  readyTimeout: 30000
};

// Directory cu imaginile pe serverul vechi
const REMOTE_IMAGE_DIR = '/media/d/DATA/';

// Configurare conexiune la PostgreSQL
const DB_CONFIG = {
  host: '194.102.35.244',
  port: 5432,
  database: 'REDACTED_v2',
  user: 'REDACTED',
  password: 'REDACTED',
  ssl: false
};

/**
 * Conectare la server via SSH și listare completă a imaginilor
 */
async function listRemoteImages() {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    const images = [];

    console.log('🔌 Conectare SSH la server...');
    console.log(`   Host: ${SSH_CONFIG.host}:${SSH_CONFIG.port}`);
    console.log(`   Directory: ${REMOTE_IMAGE_DIR}`);

    conn.on('ready', () => {
      console.log('✅ Conexiune SSH stabilită!\n');
      
      // Comandă pentru listare detaliată a imaginilor
      const command = `cd ${REMOTE_IMAGE_DIR} && ls -lh *.{jpg,jpeg,png,gif,tif,tiff,JPG,JPEG,PNG,GIF,TIF,TIFF} 2>/dev/null | tail -n +2`;
      
      conn.exec(command, (err, stream) => {
        if (err) {
          conn.end();
          return reject(err);
        }

        let output = '';
        let errorOutput = '';

        stream.on('close', (code, signal) => {
          conn.end();
          
          if (code !== 0 && errorOutput) {
            return reject(new Error(`Command failed: ${errorOutput}`));
          }

          // Parse output
          const lines = output.trim().split('\n');
          lines.forEach(line => {
            // Parse ls -lh output: permissions links owner group size date time filename
            const parts = line.trim().split(/\s+/);
            if (parts.length >= 9) {
              const filename = parts.slice(8).join(' ');
              const size = parts[4];
              const date = `${parts[5]} ${parts[6]} ${parts[7]}`;
              
              images.push({
                filename: filename,
                size: size,
                date: date,
                path: path.join(REMOTE_IMAGE_DIR, filename)
              });
            }
          });

          console.log(`📊 Găsite ${images.length} imagini pe server\n`);
          resolve(images);
        });

        stream.on('data', (data) => {
          output += data.toString();
        });

        stream.stderr.on('data', (data) => {
          errorOutput += data.toString();
        });
      });
    });

    conn.on('error', (err) => {
      console.error('❌ Eroare conexiune SSH:', err.message);
      reject(err);
    });

    conn.connect(SSH_CONFIG);
  });
}

/**
 * Verifică structura tabelelor de imagini din PostgreSQL
 */
async function checkDatabaseStructure() {
  const client = new PgClient(DB_CONFIG);
  
  try {
    console.log('🔌 Conectare la PostgreSQL REDACTED_v2...');
    await client.connect();
    console.log('✅ Conexiune PostgreSQL stabilită!\n');

    // Verifică dacă există tabele pentru imagini
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_name LIKE '%image%' OR table_name LIKE '%media%' OR table_name LIKE '%gallery%'
      ORDER BY table_name;
    `;
    
    const tablesResult = await client.query(tablesQuery);
    console.log('📋 Tabele relevante pentru imagini:');
    tablesResult.rows.forEach(row => {
      console.log(`   - ${row.table_name}`);
    });
    console.log('');

    // Verifică toate tabelele principale
    const mainTablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `;
    
    const mainTablesResult = await client.query(mainTablesQuery);
    console.log('📋 Toate tabelele din baza de date:');
    mainTablesResult.rows.forEach(row => {
      console.log(`   - ${row.table_name}`);
    });
    console.log('');

    // Verifică item-urile existente
    const itemsQuery = `
      SELECT COUNT(*) as count FROM items WHERE deleted_at IS NULL;
    `;
    
    const itemsResult = await client.query(itemsQuery);
    console.log(`📦 Item-uri active în baza de date: ${itemsResult.rows[0].count}\n`);

    // Verifică structura tabelului items
    const itemsStructureQuery = `
      SELECT column_name, data_type, character_maximum_length
      FROM information_schema.columns
      WHERE table_name = 'items' AND table_schema = 'public'
      ORDER BY ordinal_position;
    `;
    
    const itemsStructureResult = await client.query(itemsStructureQuery);
    console.log('📋 Structura tabelului items:');
    itemsStructureResult.rows.forEach(row => {
      console.log(`   - ${row.column_name}: ${row.data_type}${row.character_maximum_length ? `(${row.character_maximum_length})` : ''}`);
    });
    console.log('');

    return {
      imageTables: tablesResult.rows,
      allTables: mainTablesResult.rows,
      itemsCount: itemsResult.rows[0].count,
      itemsStructure: itemsStructureResult.rows
    };

  } catch (error) {
    console.error('❌ Eroare la verificarea bazei de date:', error.message);
    throw error;
  } finally {
    await client.end();
  }
}

/**
 * Analizează pattern-urile de naming ale imaginilor
 */
function analyzeImagePatterns(images) {
  console.log('🔍 Analizare pattern-uri de naming...\n');

  const patterns = {
    uuid: [],           // Format UUID: 00b6530720c75f1edfb15be7c83bb944.tif
    hashWithUnderscore: [], // Format cu underscore: 00c4a86c14ac466498c0ee18b2708d8f_original.jpg
    dated: [],          // Cu date în nume: 00d4075ad4ff4241b75cccdf2bb4321dd.tif
    other: []
  };

  images.forEach(img => {
    const name = img.filename;
    
    // Pattern UUID (32 caractere hex)
    if (/^[0-9a-f]{32}\.(jpe?g|png|gif|tiff?)$/i.test(name)) {
      patterns.uuid.push(img);
    }
    // Pattern cu _original
    else if (/_original\.(jpe?g|png|gif|tiff?)$/i.test(name)) {
      patterns.hashWithUnderscore.push(img);
    }
    // Pattern cu date
    else if (/\d{2}\.\d{2}\.\d{4}/.test(name)) {
      patterns.dated.push(img);
    }
    // Alte pattern-uri
    else {
      patterns.other.push(img);
    }
  });

  console.log('📊 Distribuție pattern-uri:');
  console.log(`   UUID format (32 hex chars): ${patterns.uuid.length}`);
  console.log(`   Hash cu _original: ${patterns.hashWithUnderscore.length}`);
  console.log(`   Cu date în nume: ${patterns.dated.length}`);
  console.log(`   Alte formate: ${patterns.other.length}`);
  console.log('');

  // Afișează exemple pentru fiecare pattern
  if (patterns.uuid.length > 0) {
    console.log('📝 Exemple UUID format:');
    patterns.uuid.slice(0, 5).forEach(img => {
      console.log(`   ${img.filename} (${img.size})`);
    });
    console.log('');
  }

  if (patterns.hashWithUnderscore.length > 0) {
    console.log('📝 Exemple hash cu _original:');
    patterns.hashWithUnderscore.slice(0, 5).forEach(img => {
      console.log(`   ${img.filename} (${img.size})`);
    });
    console.log('');
  }

  if (patterns.dated.length > 0) {
    console.log('📝 Exemple cu date:');
    patterns.dated.slice(0, 5).forEach(img => {
      console.log(`   ${img.filename} (${img.size})`);
    });
    console.log('');
  }

  if (patterns.other.length > 0) {
    console.log('📝 Exemple alte formate:');
    patterns.other.slice(0, 10).forEach(img => {
      console.log(`   ${img.filename} (${img.size})`);
    });
    console.log('');
  }

  return patterns;
}

/**
 * Salvează raportul de analiză în fișier JSON
 */
function saveReport(images, patterns, dbStructure) {
  const report = {
    timestamp: new Date().toISOString(),
    server: SSH_CONFIG.host,
    directory: REMOTE_IMAGE_DIR,
    totalImages: images.length,
    patterns: {
      uuid: patterns.uuid.length,
      hashWithUnderscore: patterns.hashWithUnderscore.length,
      dated: patterns.dated.length,
      other: patterns.other.length
    },
    database: {
      itemsCount: dbStructure.itemsCount,
      imageTables: dbStructure.imageTables.map(t => t.table_name),
      allTables: dbStructure.allTables.map(t => t.table_name)
    },
    images: images,
    patternExamples: {
      uuid: patterns.uuid.slice(0, 10),
      hashWithUnderscore: patterns.hashWithUnderscore.slice(0, 10),
      dated: patterns.dated.slice(0, 10),
      other: patterns.other.slice(0, 10)
    }
  };

  const reportPath = path.join(__dirname, 'tomcat-images-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  
  console.log(`💾 Raport salvat în: ${reportPath}\n`);
  return reportPath;
}

/**
 * Main function
 */
async function main() {
  try {
    console.log('╔════════════════════════════════════════════════════════════════╗');
    console.log('║  Analiza Imaginilor din Serverul Tomcat                        ║');
    console.log('║  Migrare către PostgreSQL REDACTED_v2                   ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');

    // Step 1: Listare imagini de pe server
    console.log('📋 STEP 1: Listare imagini de pe server Tomcat\n');
    const images = await listRemoteImages();

    if (images.length === 0) {
      console.log('⚠️  Nu s-au găsit imagini pe server!');
      return;
    }

    // Step 2: Verificare structură bază de date
    console.log('📋 STEP 2: Verificare structură PostgreSQL\n');
    const dbStructure = await checkDatabaseStructure();

    // Step 3: Analiza pattern-urilor
    console.log('📋 STEP 3: Analiza pattern-urilor de naming\n');
    const patterns = analyzeImagePatterns(images);

    // Step 4: Salvare raport
    console.log('📋 STEP 4: Salvare raport\n');
    const reportPath = saveReport(images, patterns, dbStructure);

    // Afișare sumar final
    console.log('╔════════════════════════════════════════════════════════════════╗');
    console.log('║  SUMAR ANALIZĂ                                                  ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');
    console.log(`✅ Total imagini găsite: ${images.length}`);
    console.log(`✅ Item-uri în baza de date: ${dbStructure.itemsCount}`);
    console.log(`✅ Raport salvat: ${reportPath}`);
    console.log('');
    console.log('📌 Următorii pași:');
    console.log('   1. Analizează raportul JSON pentru detalii complete');
    console.log('   2. Creează tabelul pentru imagini în PostgreSQL (dacă nu există)');
    console.log('   3. Rulează scriptul de migrare pentru a copia imaginile');
    console.log('   4. Asociază imaginile cu item-urile corespunzătoare');
    console.log('');

  } catch (error) {
    console.error('\n❌ EROARE:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Rulare script
if (require.main === module) {
  main();
}

module.exports = { listRemoteImages, checkDatabaseStructure, analyzeImagePatterns };
