// SSH Tunnel pentru acces la PostgreSQL prin SSH
const { Client } = require('ssh2');
const net = require('net');

let tunnel = null;
let sshClient = null;
let localPort = null;

/**
 * Creează un SSH tunnel către serverul PostgreSQL
 * @returns {Promise<number>} Portul local pe care ascultă tunnel-ul
 */
async function createSSHTunnel() {
  return new Promise((resolve, reject) => {
    // Configurare SSH
    const sshConfig = {
      host: process.env.DB_HOST || '194.102.35.244',
      port: parseInt(process.env.SSH_PORT || '32122'),
      username: process.env.SSH_USER || 'padure',
      password: process.env.SSH_PASSWORD || 'REDACTED'
    };

    // Port local random între 15432-25432 pentru tunnel
    const localTunnelPort = Math.floor(Math.random() * 10000) + 15432;

    console.log('🔐 Conectare SSH pentru tunnel PostgreSQL...');
    console.log(`   SSH Server: ${sshConfig.host}:${sshConfig.port}`);
    console.log(`   SSH User: ${sshConfig.username}`);
    console.log(`   Local Port: ${localTunnelPort}`);
    console.log(`   Remote PostgreSQL: localhost:5432`);

    sshClient = new Client();

    sshClient.on('ready', () => {
      console.log('✅ Conexiune SSH stabilită!');
      
      // Creează server local pentru tunnel
      tunnel = net.createServer((localSocket) => {
        console.log('🔌 Conexiune nouă prin tunnel...');
        
        sshClient.forwardOut(
          '127.0.0.1',
          localSocket.localPort,
          'localhost', // PostgreSQL este pe localhost pe serverul remote
          5432,        // Portul PostgreSQL pe server
          (err, remoteSocket) => {
            if (err) {
              console.error('❌ Eroare SSH forward:', err);
              localSocket.end();
              return;
            }
            
            // Conectează socket-ul local cu cel remote
            remoteSocket.pipe(localSocket);
            localSocket.pipe(remoteSocket);
            
            remoteSocket.on('error', (error) => {
              console.error('❌ Eroare remote socket:', error);
            });
            
            localSocket.on('error', (error) => {
              console.error('❌ Eroare local socket:', error);
            });
          }
        );
      });

      tunnel.listen(localTunnelPort, '127.0.0.1', () => {
        localPort = localTunnelPort;
        console.log(`✅ SSH Tunnel activ pe localhost:${localTunnelPort}`);
        console.log('🎯 PostgreSQL este accesibil prin tunnel!');
        resolve(localTunnelPort);
      });

      tunnel.on('error', (error) => {
        console.error('❌ Eroare tunnel server:', error);
        reject(error);
      });
    });

    sshClient.on('error', (error) => {
      console.error('❌ Eroare conexiune SSH:', error);
      reject(error);
    });

    sshClient.on('end', () => {
      console.log('⚠️ Conexiune SSH închisă');
    });

    // Conectare SSH
    try {
      sshClient.connect(sshConfig);
    } catch (error) {
      console.error('❌ Eroare la conectarea SSH:', error);
      reject(error);
    }
  });
}

/**
 * Închide tunnel-ul SSH
 */
function closeSSHTunnel() {
  return new Promise((resolve) => {
    console.log('🛑 Închidere SSH tunnel...');
    
    if (tunnel) {
      tunnel.close(() => {
        console.log('✅ Tunnel închis');
        tunnel = null;
      });
    }
    
    if (sshClient) {
      sshClient.end();
      sshClient = null;
      console.log('✅ Conexiune SSH închisă');
    }
    
    localPort = null;
    resolve();
  });
}

/**
 * Obține portul local al tunnel-ului
 */
function getTunnelPort() {
  return localPort;
}

/**
 * Verifică dacă tunnel-ul este activ
 */
function isTunnelActive() {
  return tunnel !== null && sshClient !== null && localPort !== null;
}

module.exports = {
  createSSHTunnel,
  closeSSHTunnel,
  getTunnelPort,
  isTunnelActive
};
