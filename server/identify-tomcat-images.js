/**
 * Script pentru identificarea imaginilor din serverul Tomcat vechi
 * și pregătirea migrării lor în PostgreSQL REDACTED_v2
 * 
 * Server Tomcat: 194.102.35.244:8080
 * User: tomcat-performing-arts
 * Pass: REDACTED
 * 
 * Directory imagini: /media/d/DATA/
 * 
 * Target DB: PostgreSQL REDACTED_v2
 */

const fs = require('fs');
const path = require('path');
const { Client } = require('ssh2');

// Configurare conexiune SSH la serverul Tomcat
const SSH_CONFIG = {
  host: '194.102.35.244',
  port: 32122, // Port SSH custom
  username: 'padure',
  password: 'REDACTED'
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
 * Conectare la serverul Tomcat via SSH și listare imagini
 */
async function listTomcatImages() {
  return new Promise((resolve, reject) => {
    const conn = new Client();
    const images = [];

    console.log('🔌 Încercare conectare SSH la server Tomcat...');
    console.log(`   Host: ${SSH_CONFIG.host}:${SSH_CONFIG.port}`);
    console.log(`   User: ${SSH_CONFIG.username}`);

    conn.on('ready', () => {
      console.log('✅ Conectat la server Tomcat via SSH');

      // Comandă pentru listarea recursivă a imaginilor
      const command = `find ${REMOTE_IMAGE_DIR} -type f \\( -iname "*.jpg" -o -iname "*.jpeg" -o -iname "*.png" -o -iname "*.gif" -o -iname "*.tif" -o -iname "*.tiff" \\) -exec ls -lh {} \\; 2>/dev/null`;
      
      console.log(`📂 Execut comandă: ${command}`);

      conn.exec(command, (err, stream) => {
        if (err) {
          conn.end();
          return reject(err);
        }

        let output = '';
        let errorOutput = '';

        stream.on('close', (code, signal) => {
          conn.end();
          
          if (code !== 0) {
            console.error(`❌ Comandă terminată cu cod: ${code}`);
            console.error(`Error output: ${errorOutput}`);
            return reject(new Error(`Command failed with code ${code}`));
          }

          // Parsare output
          const lines = output.trim().split('\n');
          console.log(`\n📊 Găsite ${lines.length} linii de output`);

          lines.forEach(line => {
            // Format: -rw-r--r-- 1 user group size date time /path/to/file.jpg
            const match = line.match(/^([^\s]+)\s+\d+\s+([^\s]+)\s+([^\s]+)\s+(\d+[KMG]?)\s+(.+?)\s+(\d+:\d+|\w+\s+\d+)\s+(.+)$/);
            
            if (match) {
              const [, permissions, owner, group, size, date, time, filepath] = match;
              
              images.push({
                filepath: filepath.trim(),
                filename: path.basename(filepath.trim()),
                size: size,
                owner: owner,
                permissions: permissions,
                date: `${date} ${time}`
              });
            }
          });

          console.log(`\n✅ Identificate ${images.length} imagini\n`);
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
      console.error('❌ Eroare conectare SSH:', err.message);
      
      // Dacă SSH nu funcționează, sugerăm alternative
      if (err.code === 'ECONNREFUSED') {
        console.log('\n⚠️  Portul SSH (22) este refuzat.');
        console.log('📋 Alternative pentru a identifica imaginile:');
        console.log('   1. Conectare via SFTP cu port alternativ');
        console.log('   2. Acces direct la director prin interfață web Tomcat');
        console.log('   3. Export manual al listei de fișiere');
        console.log('   4. Acces prin panoul de control al serverului\n');
      }
      
      reject(err);
    });

    // Încercare conexiune
    conn.connect(SSH_CONFIG);
  });
}

/**
 * Analiză nomenclatură imagini pentru identificare asocieri
 */
function analyzeImageNaming(images) {
  console.log('🔍 Analizare nomenclatură imagini...\n');

  const analysis = {
    total: images.length,
    patterns: {},
    byExtension: {},
    potentialMatches: []
  };

  images.forEach(img => {
    // Analiză extensie
    const ext = path.extname(img.filename).toLowerCase();
    analysis.byExtension[ext] = (analysis.byExtension[ext] || 0) + 1;

    // Analiză pattern nume
    const nameWithoutExt = path.basename(img.filename, ext);
    
    // Identificare pattern-uri comune
    if (/^\d+$/.test(nameWithoutExt)) {
      analysis.patterns['numeric_only'] = (analysis.patterns['numeric_only'] || 0) + 1;
    } else if (/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(nameWithoutExt)) {
      analysis.patterns['uuid'] = (analysis.patterns['uuid'] || 0) + 1;
    } else if (/^[a-f0-9]{32}$/i.test(nameWithoutExt)) {
      analysis.patterns['md5_hash'] = (analysis.patterns['md5_hash'] || 0) + 1;
    } else if (nameWithoutExt.includes('_')) {
      analysis.patterns['contains_underscore'] = (analysis.patterns['contains_underscore'] || 0) + 1;
    } else if (nameWithoutExt.includes('-')) {
      analysis.patterns['contains_dash'] = (analysis.patterns['contains_dash'] || 0) + 1;
    } else {
      analysis.patterns['other'] = (analysis.patterns['other'] || 0) + 1;
    }

    analysis.potentialMatches.push({
      filename: img.filename,
      namePattern: nameWithoutExt,
      filepath: img.filepath,
      size: img.size
    });
  });

  return analysis;
}

/**
 * Salvare raport în fișier
 */
function saveReport(images, analysis) {
  const reportPath = path.join(__dirname, 'tomcat-images-report.json');
  const txtReportPath = path.join(__dirname, 'tomcat-images-report.txt');

  // Raport JSON
  const jsonReport = {
    timestamp: new Date().toISOString(),
    source: {
      server: SSH_CONFIG.host,
      directory: REMOTE_IMAGE_DIR
    },
    summary: {
      total_images: analysis.total,
      extensions: analysis.byExtension,
      naming_patterns: analysis.patterns
    },
    images: images,
    potential_matches: analysis.potentialMatches
  };

  fs.writeFileSync(reportPath, JSON.stringify(jsonReport, null, 2));
  console.log(`\n✅ Raport JSON salvat: ${reportPath}`);

  // Raport text
  let txtContent = '';
  txtContent += '='.repeat(80) + '\n';
  txtContent += 'RAPORT IDENTIFICARE IMAGINI - SERVER TOMCAT VECHI\n';
  txtContent += '='.repeat(80) + '\n\n';
  txtContent += `Data: ${new Date().toLocaleString('ro-RO')}\n`;
  txtContent += `Server: ${SSH_CONFIG.host}\n`;
  txtContent += `Director: ${REMOTE_IMAGE_DIR}\n\n`;

  txtContent += `STATISTICI:\n`;
  txtContent += `-`.repeat(40) + '\n';
  txtContent += `Total imagini: ${analysis.total}\n\n`;

  txtContent += `Distribuție pe extensii:\n`;
  Object.entries(analysis.byExtension).forEach(([ext, count]) => {
    txtContent += `  ${ext.padEnd(10)} : ${count} imagini\n`;
  });

  txtContent += `\nPattern-uri nomenclatură:\n`;
  Object.entries(analysis.patterns).forEach(([pattern, count]) => {
    txtContent += `  ${pattern.padEnd(25)} : ${count} imagini\n`;
  });

  txtContent += `\n\nLISTA IMAGINILOR:\n`;
  txtContent += `=`.repeat(80) + '\n';

  images.slice(0, 100).forEach((img, idx) => {
    txtContent += `\n${idx + 1}. ${img.filename}\n`;
    txtContent += `   Path: ${img.filepath}\n`;
    txtContent += `   Size: ${img.size}\n`;
    txtContent += `   Date: ${img.date}\n`;
  });

  if (images.length > 100) {
    txtContent += `\n... și încă ${images.length - 100} imagini\n`;
  }

  fs.writeFileSync(txtReportPath, txtContent);
  console.log(`✅ Raport TEXT salvat: ${txtReportPath}\n`);

  // Afișare preview în consolă
  console.log('\n📊 SUMAR ANALIZA:');
  console.log('─'.repeat(60));
  console.log(`Total imagini găsite: ${analysis.total}`);
  console.log(`\nExtensii:`);
  Object.entries(analysis.byExtension).forEach(([ext, count]) => {
    console.log(`  ${ext}: ${count}`);
  });
  console.log(`\nPattern-uri nume:`);
  Object.entries(analysis.patterns).forEach(([pattern, count]) => {
    console.log(`  ${pattern}: ${count}`);
  });

  // Preview primele 10 imagini
  console.log(`\n📸 Preview primele 10 imagini:`);
  images.slice(0, 10).forEach((img, idx) => {
    console.log(`  ${idx + 1}. ${img.filename} (${img.size})`);
  });

  if (images.length > 10) {
    console.log(`  ... și încă ${images.length - 10} imagini`);
  }
  console.log('─'.repeat(60) + '\n');
}

/**
 * Funcție principală
 */
async function main() {
  console.log('🚀 START - Identificare imagini din serverul Tomcat vechi\n');
  console.log('═'.repeat(70));
  console.log('  Server: 194.102.35.244:8080');
  console.log('  User: tomcat-performing-arts');
  console.log('  Directory: /media/d/DATA/');
  console.log('  Target DB: REDACTED_v2 @ 194.102.35.244:5432');
  console.log('═'.repeat(70) + '\n');

  try {
    // Pas 1: Listare imagini de pe server
    const images = await listTomcatImages();

    if (images.length === 0) {
      console.log('⚠️  Nu au fost găsite imagini în directorul specificat.');
      console.log('   Verificați path-ul: ' + REMOTE_IMAGE_DIR);
      return;
    }

    // Pas 2: Analiză nomenclatură
    const analysis = analyzeImageNaming(images);

    // Pas 3: Salvare raport
    saveReport(images, analysis);

    console.log('✅ FINALIZAT - Identificare imagini completă\n');
    console.log('📋 Următorii pași:');
    console.log('   1. Verificați rapoartele generate');
    console.log('   2. Identificați pattern-urile de asociere cu item-urile');
    console.log('   3. Pregătiți scriptul de migrare în PostgreSQL\n');

  } catch (error) {
    console.error('\n❌ EROARE:', error.message);
    
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
      console.log('\n💡 SOLUȚII ALTERNATIVE:');
      console.log('─'.repeat(60));
      console.log('1. Verificați dacă serverul permite conexiuni SSH');
      console.log('2. Încercați un port SSH alternativ (ex: 2222)');
      console.log('3. Folosiți SFTP client (FileZilla, WinSCP) pentru a accesa directorul');
      console.log('4. Cereți administratorului să exporte lista de fișiere');
      console.log('5. Accesați directorul prin interfața web Tomcat manager');
      console.log('\n📝 Pentru export manual, rulați pe server:');
      console.log(`   find ${REMOTE_IMAGE_DIR} -type f -exec ls -lh {{}} \\; > images-list.txt`);
      console.log('─'.repeat(60) + '\n');
    }
    
    process.exit(1);
  }
}

// Rulare script
if (require.main === module) {
  main();
}

module.exports = {
  listTomcatImages,
  analyzeImageNaming
};
