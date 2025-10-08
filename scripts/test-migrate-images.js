/**
 * Script de TEST pentru migrarea imaginilor din SSH
 * 
 * Acest script testează procesul de migrare pe un număr limitat de imagini
 * pentru a verifica că totul funcționează corect înainte de migrarea completă.
 * 
 * MODIFICĂ: MAX_IMAGES_PER_TYPE pentru a testa mai multe/mai puține imagini
 */

const ImageMigrationService = require('./migrate-images-from-ssh');

// Numărul maxim de imagini de testat pentru fiecare tip de entitate
const MAX_IMAGES_PER_TYPE = 2;

class TestMigrationService extends ImageMigrationService {
  constructor() {
    super();
    this.testMode = true;
    console.log(`\n⚠️ MOD TEST ACTIVAT - Se vor procesa maxim ${MAX_IMAGES_PER_TYPE} imagini per tip\n`);
  }

  /**
   * Override pentru a limita numărul de fișiere procesate
   */
  async processDirectory(entityType, remotePath) {
    try {
      console.log(`\n📁 [TEST] Procesare director: ${remotePath}`);
      
      const files = await this.listSSHDirectory(remotePath);
      console.log(`📊 Găsite ${files.length} imagini în ${remotePath}`);
      
      // Limitează numărul de fișiere în modul test
      const filesToProcess = files.slice(0, MAX_IMAGES_PER_TYPE);
      console.log(`🧪 [TEST] Se vor procesa doar ${filesToProcess.length} imagini din ${files.length} disponibile`);
      
      if (filesToProcess.length === 0) {
        console.log(`⚠️ Nu sunt imagini de procesat în ${remotePath}`);
        return;
      }
      
      for (const file of filesToProcess) {
        const fullPath = `${remotePath}/${file.filename}`;
        await this.processImage(entityType, fullPath, file.filename);
        
        // Adaugă o pauză scurtă între imagini pentru a fi mai ușor de urmărit
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    } catch (error) {
      if (error.code === 2) {
        console.log(`⚠️ Directorul ${remotePath} nu există`);
      } else {
        console.error(`❌ Eroare procesare director ${remotePath}:`, error);
      }
    }
  }

  /**
   * Override pentru raportare test
   */
  async migrate() {
    console.log('🧪 RULARE ÎN MOD TEST\n');
    console.log('='.repeat(60));
    console.log('ATENȚIE: Acesta este un test! Doar un număr limitat de imagini');
    console.log('vor fi procesate pentru a verifica funcționalitatea.');
    console.log(`Maxim ${MAX_IMAGES_PER_TYPE} imagini per tip de entitate.`);
    console.log('='.repeat(60));
    console.log('');
    
    try {
      // Conectare
      await this.connectSSH();
      await this.connectPostgres();
      
      // Procesează fiecare tip de entitate
      const ENTITY_PATHS = {
        institutions: '/media/d/DATA/institutions',
        persons: '/media/d/DATA/persons',
        productions: '/media/d/DATA/productions',
        works: '/media/d/DATA/works'
      };
      
      for (const [entityType, remotePath] of Object.entries(ENTITY_PATHS)) {
        await this.processDirectory(entityType, remotePath);
      }
      
      // Afișează statistici finale
      console.log('\n' + '='.repeat(60));
      console.log('🧪 STATISTICI TEST:');
      console.log('='.repeat(60));
      console.log(`✅ Procesate:   ${this.stats.processed}`);
      console.log(`✅ Succese:     ${this.stats.successful}`);
      console.log(`❌ Eșecuri:     ${this.stats.failed}`);
      console.log(`⏭️ Omise:       ${this.stats.skipped}`);
      console.log('\nPe tip de entitate:');
      console.log(`  🏛️ Institutions: ${this.stats.byEntityType.institutions}`);
      console.log(`  👤 Persons:      ${this.stats.byEntityType.persons}`);
      console.log(`  🎭 Productions:  ${this.stats.byEntityType.productions}`);
      console.log(`  📚 Works:        ${this.stats.byEntityType.works}`);
      console.log('='.repeat(60));
      
      // Raportare finală
      console.log('\n📝 RAPORT TEST:');
      if (this.stats.failed === 0 && this.stats.successful > 0) {
        console.log('✅ Toate imaginile testate au fost migrate cu succes!');
        console.log('✅ Poți continua cu migrarea completă folosind:');
        console.log('   node scripts/migrate-images-from-ssh.js');
        console.log('   SAU');
        console.log('   .\\scripts\\migrate-images.ps1');
      } else if (this.stats.failed > 0) {
        console.log('⚠️ Au fost detectate erori în timpul testului.');
        console.log('⚠️ Verifică mesajele de eroare și corectează problemele');
        console.log('   înainte de a rula migrarea completă.');
      } else {
        console.log('⚠️ Nicio imagine nu a fost procesată.');
        console.log('⚠️ Verifică că directoarele exist și conțin imagini.');
      }
      console.log('');
      
    } catch (error) {
      console.error('❌ Eroare generală în timpul testului:', error);
      throw error;
    } finally {
      // Închide conexiunile
      if (this.sshClient) {
        this.sshClient.end();
        console.log('🔌 Conexiune SSH închisă');
      }
      if (this.pgClient) {
        await this.pgClient.end();
        console.log('🔌 Conexiune PostgreSQL închisă');
      }
    }
  }
}

// Rulează testul
async function runTest() {
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║  🧪 TEST MIGRARE IMAGINI SSH -> PostgreSQL                ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
  
  // Verifică dacă parola SSH este setată
  if (!process.env.SSH_PASSWORD) {
    console.error('❌ Eroare: Parola SSH nu este setată!');
    console.log('Setează variabila de mediu SSH_PASSWORD:');
    console.log('');
    console.log('PowerShell:');
    console.log('  $env:SSH_PASSWORD = "parola_ta"');
    console.log('  node scripts/test-migrate-images.js');
    console.log('');
    process.exit(1);
  }
  
  const testService = new TestMigrationService();
  
  try {
    await testService.migrate();
    console.log('\n✅ Test completat cu succes!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Test eșuat:', error);
    process.exit(1);
  }
}

// Rulează doar dacă este executat direct
if (require.main === module) {
  runTest();
}

module.exports = TestMigrationService;
