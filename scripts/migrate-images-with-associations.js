// Script complet pentru migrarea imaginilor cu asocieri automate
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const { Client } = require('pg');

const dbConfig = {
  host: '194.102.35.244',
  port: 5432,
  database: 'REDACTED_v2',
  user: 'REDACTED',
  password: 'REDACTED'
};

const imagesDir = path.join(__dirname, '..', 'migrated-images', 'all-images');

const MIME_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.tif': 'image/tiff',
  '.tiff': 'image/tiff'
};

class ImageMigration {
  constructor() {
    this.client = null;
    this.stats = {
      totalImages: 0,
      uploadedToDirectus: 0,
      skippedDuplicates: 0,
      associationsFound: 0,
      associationsUpdated: 0,
      associationsNotFound: 0,
      errors: 0
    };
    
    // Cache pentru asocieri existente
    this.existingAssociations = {
      institution: new Map(),
      person: new Map(),
      production: new Map(),
      work: new Map()
    };
  }

  async connect() {
    console.log('🔌 Conectare la PostgreSQL...');
    this.client = new Client(dbConfig);
    await this.client.connect();
    console.log('✅ Conectat la REDACTED_v2\n');
  }

  async disconnect() {
    if (this.client) {
      await this.client.end();
      console.log('\n🔌 Deconectat de la PostgreSQL');
    }
  }

  // Calculeaza hash MD5 pentru imagine (fara extensie, ca in baza de date)
  calculateHash(buffer) {
    return crypto.createHash('md5').update(buffer).digest('hex');
  }

  // Genereaza UUID v4
  generateUUID() {
    return crypto.randomUUID();
  }

  // Incarca toate asocierile existente din baza de date
  async loadExistingAssociations() {
    console.log('📊 Incarcare asocieri existente din baza de date...\n');

    // __institution_image
    const institutionResult = await this.client.query(`
      SELECT image_id, institution_id, id, position, rank, title, description
      FROM __institution_image
    `);
    institutionResult.rows.forEach(row => {
      this.existingAssociations.institution.set(row.image_id, row);
    });
    console.log(`  ✅ Institutii: ${institutionResult.rows.length} asocieri`);

    // __person_image
    const personResult = await this.client.query(`
      SELECT image_id, person_id, id, position, rank, title, description
      FROM __person_image
    `);
    personResult.rows.forEach(row => {
      this.existingAssociations.person.set(row.image_id, row);
    });
    console.log(`  ✅ Persoane: ${personResult.rows.length} asocieri`);

    // __production_image
    const productionResult = await this.client.query(`
      SELECT image_id, production_id, id, position, rank, title, description
      FROM __production_image
    `);
    productionResult.rows.forEach(row => {
      this.existingAssociations.production.set(row.image_id, row);
    });
    console.log(`  ✅ Productii: ${productionResult.rows.length} asocieri`);

    // __work_image - NOTE: foloseste deja UUID-uri, nu hash-uri
    const workResult = await this.client.query(`
      SELECT image_id, work_id, id, title, description
      FROM __work_image
    `);
    console.log(`  ℹ️  Lucrari: ${workResult.rows.length} asocieri (deja migrare cu UUID)`);

    console.log('');
  }

  // Verifica daca imaginea exista deja in directus_files (pe baza numelui de fisier)
  async imageExistsInDirectus(filename) {
    const result = await this.client.query(
      'SELECT id FROM directus_files WHERE filename_download = $1 OR filename_disk = $1',
      [filename]
    );
    return result.rows.length > 0 ? result.rows[0].id : null;
  }

  // Incarca o imagine in directus_files
  async uploadToDirectus(filePath, filename, hash) {
    try {
      // Verifica daca exista deja
      const existingId = await this.imageExistsInDirectus(filename);
      if (existingId) {
        console.log(`    ⏭️  Deja in directus_files (ID: ${existingId})`);
        this.stats.skippedDuplicates++;
        return existingId;
      }

      // Citeste fisierul
      const buffer = await fs.readFile(filePath);
      const fileSize = buffer.length;
      const ext = path.extname(filename).toLowerCase();
      const mimeType = MIME_TYPES[ext] || 'application/octet-stream';
      const fileId = this.generateUUID();
      const now = new Date().toISOString();

      // Insereaza in directus_files
      await this.client.query(`
        INSERT INTO directus_files (
          id, storage, filename_disk, filename_download, 
          title, type, filesize, uploaded_on, modified_on
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `, [
        fileId,
        'local',
        filename,
        filename,
        path.parse(filename).name,
        mimeType,
        fileSize,
        now,
        now
      ]);

      console.log(`    ✅ Incarcat in directus_files (${(fileSize / 1024).toFixed(2)} KB)`);
      this.stats.uploadedToDirectus++;
      return fileId;

    } catch (error) {
      console.error(`    ❌ Eroare upload: ${error.message}`);
      this.stats.errors++;
      return null;
    }
  }

  // Actualizeaza asocierile existente cu noul UUID
  async updateAssociations(hash, newUUID, entityType, metadata) {
    const updates = [];

    // Verifica fiecare tip de entitate
    for (const [type, associationsMap] of Object.entries(this.existingAssociations)) {
      if (associationsMap.has(hash)) {
        const assoc = associationsMap.get(hash);
        const tableName = `__${type}_image`;
        
        try {
          await this.client.query(`
            UPDATE ${tableName}
            SET image_id = $1
            WHERE id = $2
          `, [newUUID, assoc.id]);

          updates.push({ type, entityId: assoc[`${type}_id`] });
          this.stats.associationsUpdated++;
          
          console.log(`    🔗 Asociere actualizata: ${type} #${assoc[`${type}_id`]}`);
        } catch (error) {
          console.error(`    ❌ Eroare actualizare ${type}: ${error.message}`);
          this.stats.errors++;
        }
      }
    }

    if (updates.length === 0) {
      console.log(`    ⚠️  Nicio asociere gasita pentru hash ${hash}`);
      this.stats.associationsNotFound++;
    } else {
      this.stats.associationsFound++;
    }

    return updates;
  }
  // Extrage hash-ul din numele fisierului
  extractHashFromFilename(filename) {
    // Format: {hash}_original.jpg sau {hash}.jpg
    const nameWithoutExt = path.parse(filename).name;
    
    // Daca se termina cu "_original", extrage hash-ul
    if (nameWithoutExt.endsWith('_original')) {
      return nameWithoutExt.replace('_original', '');
    }
    
    // Altfel, numele complet (fara extensie) este hash-ul
    return nameWithoutExt;
  }

  // Proceseaza o imagine
  async processImage(filePath, filename) {
    console.log(`\n📸 ${filename}`);

    try {
      // Extrage hash-ul din numele fisierului
      const hash = this.extractHashFromFilename(filename);
      console.log(`    🔢 Hash MD5 (din nume): ${hash}`);

      // Incarca in directus_files
      const directusId = await this.uploadToDirectus(filePath, filename, hash);
      if (!directusId) {
        return;
      }

      // Actualizeaza asocierile
      await this.updateAssociations(hash, directusId, 'image', { filename, hash });

    } catch (error) {
      console.error(`    ❌ Eroare procesare: ${error.message}`);
      this.stats.errors++;
    }
  }

  // Proceseaza toate imaginile
  async processAllImages() {
    console.log('📂 Citire imagini din:', imagesDir);
    console.log('');

    let files;
    try {
      files = await fs.readdir(imagesDir);
    } catch (error) {
      console.error('❌ Nu pot citi directorul:', error.message);
      return;
    }

    // Filtreaza doar imaginile
    const imageFiles = files.filter(file => {
      const ext = path.extname(file).toLowerCase();
      return MIME_TYPES.hasOwnProperty(ext);
    });

    this.stats.totalImages = imageFiles.length;
    console.log(`📊 Gasit ${this.stats.totalImages} imagini\n`);
    console.log('='.repeat(70));

    if (this.stats.totalImages === 0) {
      console.log('⚠️  Nu exista imagini de procesat!');
      return;
    }

    // Proceseaza fiecare imagine
    for (let i = 0; i < imageFiles.length; i++) {
      const filename = imageFiles[i];
      const filePath = path.join(imagesDir, filename);
      
      console.log(`\n[${i + 1}/${this.stats.totalImages}]`);
      await this.processImage(filePath, filename);
    }
  }

  // Afiseaza statistici finale
  printStats() {
    console.log('\n' + '='.repeat(70));
    console.log('📊 STATISTICI FINALE');
    console.log('='.repeat(70));
    console.log(`Total imagini procesate:        ${this.stats.totalImages}`);
    console.log(`✅ Incarcate in directus_files:  ${this.stats.uploadedToDirectus}`);
    console.log(`⏭️  Deja existente:              ${this.stats.skippedDuplicates}`);
    console.log(`🔗 Imagini cu asocieri gasite:  ${this.stats.associationsFound}`);
    console.log(`✏️  Asocieri actualizate:        ${this.stats.associationsUpdated}`);
    console.log(`⚠️  Fara asocieri:               ${this.stats.associationsNotFound}`);
    console.log(`❌ Erori:                        ${this.stats.errors}`);
    console.log('='.repeat(70));
    
    if (this.stats.associationsUpdated > 0) {
      console.log('\n✅ MIGRARE REUSITA!');
      console.log('Imaginile au fost incarcate in directus_files si asociate cu entitatile.');
    }
    
    if (this.stats.associationsNotFound > 0) {
      console.log(`\n⚠️  ${this.stats.associationsNotFound} imagini nu au fost gasite in tabelele de asociere.`);
      console.log('Acestea vor trebui asociate manual prin interfata admin.');
    }
  }
}

// Functie principala
async function main() {
  const migration = new ImageMigration();

  try {
    await migration.connect();
    await migration.loadExistingAssociations();
    await migration.processAllImages();
    migration.printStats();
  } catch (error) {
    console.error('\n❌ EROARE FATALA:', error.message);
    console.error(error.stack);
  } finally {
    await migration.disconnect();
  }
}

main();
