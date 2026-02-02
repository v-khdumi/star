// SFTP Client pentru acces la imaginile de pe serverul remote
const { Client } = require('ssh2');

// Cache pentru conexiunea SFTP activă
let sftpClient = null;
let sshConnection = null;
let connectionPromise = null;
let lastActivity = Date.now();
const CONNECTION_TIMEOUT = 5 * 60 * 1000; // 5 minute inactivitate

// Configurare SSH
const sshConfig = {
  host: process.env.DB_HOST || '194.102.35.244',
  port: parseInt(process.env.SSH_PORT || '32122'),
  username: process.env.SSH_USER || 'padure',
  password: process.env.SSH_PASSWORD || 'REDACTED',
  readyTimeout: 30000,
  keepaliveInterval: 10000
};

/**
 * Obține o conexiune SFTP (creează una nouă sau reutilizează existentă)
 * @returns {Promise<object>} Clientul SFTP
 */
async function getSFTPConnection() {
  lastActivity = Date.now();
  
  // Dacă există deja o conexiune activă, o returnăm
  if (sftpClient && sshConnection) {
    return sftpClient;
  }
  
  // Dacă se face deja o conexiune, așteptăm
  if (connectionPromise) {
    return connectionPromise;
  }
  
  // Creem o nouă conexiune
  connectionPromise = new Promise((resolve, reject) => {
    console.log('🔐 Conectare SFTP la serverul remote...');
    console.log(`   Server: ${sshConfig.host}:${sshConfig.port}`);
    console.log(`   User: ${sshConfig.username}`);
    
    sshConnection = new Client();
    
    sshConnection.on('ready', () => {
      console.log('✅ Conexiune SSH stabilită, inițializare SFTP...');
      
      sshConnection.sftp((err, sftp) => {
        if (err) {
          console.error('❌ Eroare la inițializarea SFTP:', err);
          sshConnection.end();
          sshConnection = null;
          connectionPromise = null;
          reject(err);
          return;
        }
        
        console.log('✅ SFTP gata de utilizare!');
        sftpClient = sftp;
        connectionPromise = null;
        
        // Setează cleanup automat după inactivitate
        startInactivityTimer();
        
        resolve(sftp);
      });
    });
    
    sshConnection.on('error', (error) => {
      console.error('❌ Eroare conexiune SSH:', error);
      cleanup();
      connectionPromise = null;
      reject(error);
    });
    
    sshConnection.on('end', () => {
      console.log('⚠️ Conexiune SSH închisă');
      cleanup();
    });
    
    sshConnection.on('close', () => {
      console.log('⚠️ Conexiune SSH closed');
      cleanup();
    });
    
    try {
      sshConnection.connect(sshConfig);
    } catch (error) {
      console.error('❌ Eroare la conectarea SSH:', error);
      connectionPromise = null;
      reject(error);
    }
  });
  
  return connectionPromise;
}

/**
 * Citește un fișier de pe server prin SFTP
 * @param {string} remotePath - Calea completă către fișier pe server
 * @returns {Promise<Buffer>} Conținutul fișierului
 */
async function readRemoteFile(remotePath) {
  const sftp = await getSFTPConnection();
  lastActivity = Date.now();
  
  return new Promise((resolve, reject) => {
    console.log(`📥 Citire fișier remote: ${remotePath}`);
    
    // Verificăm dacă fișierul există
    sftp.stat(remotePath, (statErr, stats) => {
      if (statErr) {
        console.log(`❌ Fișierul nu există: ${remotePath}`);
        reject(new Error(`File not found: ${remotePath}`));
        return;
      }
      
      console.log(`   Dimensiune: ${stats.size} bytes`);
      
      // Citim fișierul
      const chunks = [];
      const readStream = sftp.createReadStream(remotePath);
      
      readStream.on('data', (chunk) => {
        chunks.push(chunk);
      });
      
      readStream.on('end', () => {
        const buffer = Buffer.concat(chunks);
        console.log(`✅ Fișier citit: ${buffer.length} bytes`);
        resolve(buffer);
      });
      
      readStream.on('error', (err) => {
        console.error(`❌ Eroare la citirea fișierului:`, err);
        reject(err);
      });
    });
  });
}

/**
 * Listează fișierele dintr-un director remote
 * @param {string} remotePath - Calea către director
 * @returns {Promise<Array>} Lista de fișiere
 */
async function listRemoteDirectory(remotePath) {
  const sftp = await getSFTPConnection();
  lastActivity = Date.now();
  
  return new Promise((resolve, reject) => {
    console.log(`📂 Listare director remote: ${remotePath}`);
    
    sftp.readdir(remotePath, (err, list) => {
      if (err) {
        console.log(`❌ Directorul nu există sau nu poate fi citit: ${remotePath}`);
        reject(err);
        return;
      }
      
      const files = list.map(item => ({
        filename: item.filename,
        isDirectory: item.attrs.isDirectory(),
        size: item.attrs.size,
        modifyTime: new Date(item.attrs.mtime * 1000)
      }));
      
      console.log(`✅ Găsite ${files.length} fișiere în ${remotePath}`);
      resolve(files);
    });
  });
}

/**
 * Verifică dacă un fișier sau director există
 * @param {string} remotePath - Calea către fișier/director
 * @returns {Promise<boolean>}
 */
async function remotePathExists(remotePath) {
  const sftp = await getSFTPConnection();
  lastActivity = Date.now();
  
  return new Promise((resolve) => {
    sftp.stat(remotePath, (err) => {
      resolve(!err);
    });
  });
}

/**
 * Curăță conexiunea
 */
function cleanup() {
  sftpClient = null;
  if (sshConnection) {
    try {
      sshConnection.end();
    } catch (e) {
      // ignore
    }
    sshConnection = null;
  }
}

/**
 * Închide conexiunea SFTP manual
 */
function closeSFTPConnection() {
  console.log('🛑 Închidere conexiune SFTP...');
  cleanup();
}

/**
 * Verifică inactivitatea și închide conexiunea dacă e prea veche
 */
let inactivityTimer = null;
function startInactivityTimer() {
  if (inactivityTimer) {
    clearInterval(inactivityTimer);
  }
  
  inactivityTimer = setInterval(() => {
    if (Date.now() - lastActivity > CONNECTION_TIMEOUT) {
      console.log('⏰ Conexiune SFTP închisă din cauza inactivității');
      cleanup();
      clearInterval(inactivityTimer);
      inactivityTimer = null;
    }
  }, 60000); // Verifică la fiecare minut
}

/**
 * Verifică dacă conexiunea SFTP e activă
 */
function isSFTPConnected() {
  return sftpClient !== null && sshConnection !== null;
}

module.exports = {
  getSFTPConnection,
  readRemoteFile,
  listRemoteDirectory,
  remotePathExists,
  closeSFTPConnection,
  isSFTPConnected
};
