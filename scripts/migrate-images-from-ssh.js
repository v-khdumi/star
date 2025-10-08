/**
 * Script pentru migrarea imaginilor din serverul SSH în baza de date PostgreSQL REDACTED_v2
 * 
 * Acest script:
 * 1. Se conectează la serverul SSH (194.102.35.244:32122)
 * 2. Citește imaginile din /media/d/DATA/
 * 3. Le copiază în baza de date PostgreSQL REDACTED_v2
 * 4. Le asociază cu item-urile corespunzătoare (institutions, persons, productions, works)
 * 
 * IMPORTANT: Fișierele originale de pe server rămân intacte (COPY, nu MOVE)
 */

const { Client } = require('ssh2');
const { Client: PgClient } = require('pg');
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

// Configurație SSH
const SSH_CONFIG = {
  host: '194.102.35.244',
  port: 32122,
  username: 'padure',
  password: process.env.SSH_PASSWORD || '', // Va trebui să introduci parola la prompt
  readyTimeout: 30000
};

// Configurație PostgreSQL
const PG_CONFIG = {
  host: '194.102.35.244',
  port: 5432,
  database: 'REDACTED_v2',
  user: 'REDACTED',
  password: 'REDACTED',
  ssl: false
};

// Directoare de pe server SSH
const SSH_BASE_PATH = '/media/d/DATA';
const ENTITY_PATHS = {
  institutions: `${SSH_BASE_PATH}/institutions`,
  persons: `${SSH_BASE_PATH}/persons`,
  productions: `${SSH_BASE_PATH}/productions`,
  works: `${SSH_BASE_PATH}/works`
};

class ImageMigrationService {
  constructor() {
    this.sshClient = null;
    this.pgClient = null;
    this.stats = {
      processed: 0,
      successful: 0,
      failed: 0,
      skipped: 0,
      byEntityType: {
        institutions: 0,
        persons: 0,
        productions: 0,
        works: 0
      }
    };
  }

  /**
   * Conectare la serverul SSH
   */
  async connectSSH() {
    return new Promise((resolve, reject) => {
      console.log('🔌 Conectare la serverul SSH...');
      
      this.sshClient = new Client();
      
      this.sshClient.on('ready', () => {
        console.log('✅ Conectat la SSH cu succes!');
        resolve();
      });
      
      this.sshClient.on('error', (err) => {
        console.error('❌ Eroare SSH:', err);
        reject(err);
      });
      
      this.sshClient.connect(SSH_CONFIG);
    });
  }

  /**
   * Conectare la PostgreSQL
   */
  async connectPostgres() {
    console.log('🔌 Conectare la PostgreSQL...');
    
    this.pgClient = new PgClient(PG_CONFIG);
    
    try {
      await this.pgClient.connect();
      console.log('✅ Conectat la PostgreSQL cu succes!');
      
      // Testează conexiunea
      const result = await this.pgClient.query('SELECT NOW()');
      console.log('⏰ Server time:', result.rows[0].now);
    } catch (error) {
      console.error('❌ Eroare conectare PostgreSQL:', error);
      throw error;
    }
  }

  /**
   * Listează fișiere din directorul SSH
   */
  async listSSHDirectory(remotePath) {
    return new Promise((resolve, reject) => {
      this.sshClient.sftp((err, sftp) => {
        if (err) return reject(err);
        
        sftp.readdir(remotePath, (err, list) => {
          if (err) return reject(err);
          
          // Filtrează doar fișierele imagine
          const imageFiles = list.filter(file => {
            const ext = path.extname(file.filename).toLowerCase();
            return ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext);
          });
          
          resolve(imageFiles);
        });
      });
    });
  }

  /**
   * Citește conținutul unui fișier de pe SSH
   */
  async readSSHFile(remotePath) {
    return new Promise((resolve, reject) => {
      this.sshClient.sftp((err, sftp) => {
        if (err) return reject(err);
        
        const chunks = [];
        const stream = sftp.createReadStream(remotePath);
        
        stream.on('data', (chunk) => {
          chunks.push(chunk);
        });
        
        stream.on('end', () => {
          resolve(Buffer.concat(chunks));
        });
        
        stream.on('error', reject);
      });
    });
  }

  /**
   * Găsește ID-ul entității bazat pe numele fișierului
   */
  async findEntityId(entityType, filename) {
    // Extrage ID-ul din nume fișier (ex: institution_123.jpg -> 123)
    const match = filename.match(/[_-](\d+)/);
    if (!match) {
      console.warn(`⚠️ Nu s-a putut extrage ID din numele fișierului: ${filename}`);
      return null;
    }
    
    const potentialId = parseInt(match[1]);
    
    // Verifică dacă entitatea există în baza de date
    let tableName;
    switch (entityType) {
      case 'institutions':
        tableName = '__institution';
        break;
      case 'persons':
        tableName = '__person';
        break;
      case 'productions':
        tableName = '__production';
        break;
      case 'works':
        tableName = '__work';
        break;
      default:
        return null;
    }
    
    try {
      const result = await this.pgClient.query(
        `SELECT id FROM ${tableName} WHERE id = $1`,
        [potentialId]
      );
      
      if (result.rows.length > 0) {
        return potentialId;
      } else {
        console.warn(`⚠️ Entitatea ${entityType} cu ID ${potentialId} nu există în baza de date`);
        return null;
      }
    } catch (error) {
      console.error(`❌ Eroare verificare entitate ${entityType}:`, error);
      return null;
    }
  }

  /**
   * Verifică dacă imaginea există deja în directus_files
   */
  async imageExists(fileHash) {
    try {
      const result = await this.pgClient.query(
        `SELECT id FROM directus_files WHERE filename_disk = $1 OR title = $2`,
        [fileHash, fileHash]
      );
      
      return result.rows.length > 0 ? result.rows[0].id : null;
    } catch (error) {
      console.error('❌ Eroare verificare imagine existentă:', error);
      return null;
    }
  }

  /**
   * Salvează imaginea în directus_files
   */
  async saveImageToDirectus(buffer, filename, mimeType) {
    try {
      // Generează hash pentru identificare unică
      const hash = crypto.createHash('md5').update(buffer).digest('hex');
      const fileSize = buffer.length;
      
      // Verifică dacă imaginea există deja
      const existingId = await this.imageExists(hash);
      if (existingId) {
        console.log(`📋 Imaginea ${filename} există deja în directus_files cu ID: ${existingId}`);
        return existingId;
      }
      
      // Generează UUID pentru ID
      const imageId = crypto.randomUUID();
      
      // Salvează în directus_files
      const result = await this.pgClient.query(`
        INSERT INTO directus_files (
          id, storage, filename_disk, filename_download, title, type, 
          filesize, uploaded_on, modified_on, charset, 
          width, height, duration, embed, description, 
          location, tags, metadata
        ) VALUES (
          $1, 'local', $2, $3, $4, $5, 
          $6, NOW(), NOW(), NULL, 
          NULL, NULL, NULL, NULL, $7, 
          NULL, NULL, NULL
        )
        RETURNING id
      `, [
        imageId,
        hash,
        filename,
        filename,
        mimeType || 'image/jpeg',
        fileSize,
        `Migrat din server SSH: ${filename}`
      ]);
      
      console.log(`✅ Imagine salvată în directus_files: ${filename} (ID: ${imageId})`);
      return imageId;
    } catch (error) {
      console.error(`❌ Eroare salvare imagine în directus_files (${filename}):`, error);
      throw error;
    }
  }

  /**
   * Asociază imaginea cu entitatea
   */
  async associateImageWithEntity(entityType, entityId, imageId, filename, position = 0) {
    try {
      let tableName, entityColumn;
      
      switch (entityType) {
        case 'institutions':
          tableName = '__institution_image';
          entityColumn = 'institution_id';
          break;
        case 'persons':
          tableName = '__person_image';
          entityColumn = 'person_id';
          break;
        case 'productions':
          tableName = '__production_image';
          entityColumn = 'production_id';
          break;
        case 'works':
          tableName = '__work_image';
          entityColumn = 'work_id';
          break;
        default:
          throw new Error(`Tip entitate necunoscut: ${entityType}`);
      }
      
      // Verifică dacă asocierea există deja
      const checkResult = await this.pgClient.query(
        `SELECT id FROM ${tableName} WHERE ${entityColumn} = $1 AND image_id = $2`,
        [entityId, imageId]
      );
      
      if (checkResult.rows.length > 0) {
        console.log(`📋 Asocierea există deja pentru ${entityType} ${entityId} cu imagine ${imageId}`);
        return;
      }
      
      // Creează asocierea
      await this.pgClient.query(`
        INSERT INTO ${tableName} (${entityColumn}, image_id, title, description, position, rank)
        VALUES ($1, $2, $3, $4, $5, 0)
      `, [
        entityId,
        imageId,
        filename,
        `Imagine migrată pentru ${entityType}`,
        position
      ]);
      
      console.log(`✅ Imagine asociată cu ${entityType} ${entityId}`);
    } catch (error) {
      console.error(`❌ Eroare asociere imagine cu ${entityType} ${entityId}:`, error);
      throw error;
    }
  }

  /**
   * Procesează o imagine
   */
  async processImage(entityType, remotePath, filename) {
    try {
      console.log(`\n📸 Procesare: ${filename} (${entityType})`);
      this.stats.processed++;
      
      // Găsește ID-ul entității
      const entityId = await this.findEntityId(entityType, filename);
      if (!entityId) {
        console.log(`⏭️ Skip: Nu s-a putut identifica entitatea pentru ${filename}`);
        this.stats.skipped++;
        return;
      }
      
      // Citește fișierul de pe SSH
      console.log(`📥 Citire fișier de pe SSH...`);
      const buffer = await this.readSSHFile(remotePath);
      console.log(`✅ Fișier citit: ${buffer.length} bytes`);
      
      // Detectează tipul MIME
      const ext = path.extname(filename).toLowerCase();
      const mimeTypes = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.gif': 'image/gif',
        '.webp': 'image/webp'
      };
      const mimeType = mimeTypes[ext] || 'image/jpeg';
      
      // Salvează în directus_files
      const imageId = await this.saveImageToDirectus(buffer, filename, mimeType);
      
      // Asociază cu entitatea
      await this.associateImageWithEntity(entityType, entityId, imageId, filename);
      
      this.stats.successful++;
      this.stats.byEntityType[entityType]++;
      console.log(`✅ Succes: ${filename} -> ${entityType} ${entityId}`);
    } catch (error) {
      console.error(`❌ Eroare procesare ${filename}:`, error);
      this.stats.failed++;
    }
  }

  /**
   * Procesează toate imaginile dintr-un director
   */
  async processDirectory(entityType, remotePath) {
    try {
      console.log(`\n📁 Procesare director: ${remotePath}`);
      
      const files = await this.listSSHDirectory(remotePath);
      console.log(`📊 Găsite ${files.length} imagini în ${remotePath}`);
      
      for (const file of files) {
        const fullPath = `${remotePath}/${file.filename}`;
        await this.processImage(entityType, fullPath, file.filename);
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
   * Rulează migrarea completă
   */
  async migrate() {
    try {
      console.log('🚀 Începere migrare imagini...\n');
      
      // Conectare
      await this.connectSSH();
      await this.connectPostgres();
      
      // Procesează fiecare tip de entitate
      for (const [entityType, remotePath] of Object.entries(ENTITY_PATHS)) {
        await this.processDirectory(entityType, remotePath);
      }
      
      // Afișează statistici finale
      console.log('\n' + '='.repeat(60));
      console.log('📊 STATISTICI FINALE:');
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
      
    } catch (error) {
      console.error('❌ Eroare generală migrare:', error);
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

// Rulează scriptul
async function main() {
  // Verifică dacă parola SSH este setată
  if (!SSH_CONFIG.password) {
    console.error('❌ Eroare: Parola SSH nu este setată!');
    console.log('Setează variabila de mediu SSH_PASSWORD sau modifică scriptul.');
    console.log('Exemplu: SET SSH_PASSWORD=parola_ta');
    process.exit(1);
  }
  
  const migrationService = new ImageMigrationService();
  
  try {
    await migrationService.migrate();
    console.log('\n✅ Migrare completă cu succes!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Migrare eșuată:', error);
    process.exit(1);
  }
}

// Rulează doar dacă este executat direct
if (require.main === module) {
  main();
}

module.exports = ImageMigrationService;
