const { Pool } = require('pg');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const { createSSHTunnel } = require('./ssh-tunnel');

// Flag pentru a ști dacă folosim SSH tunnel
const useSSHTunnel = process.env.USE_SSH_TUNNEL === 'true';

// PostgreSQL connection configuration - Auto-detect SSL based on environment
let dbConfig = {
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 5432,
  ssl: process.env.DB_SSL === 'true' ? {
    rejectUnauthorized: false,
    require: true
  } : false,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 60000,
  statement_timeout: 90000, // 90 seconds query timeout
  query_timeout: 90000,     // 90 seconds query timeout
};

let pool = null;
let isInitialized = false; // Track initialization state
let activeTunnelPort = null; // Store the active tunnel port for reuse

// 🆕 Secondary pool for production_arts_v2 database (for images)
let productionPool = null;
let isProductionPoolInitialized = false;

// Funcție pentru a adăuga event listeners la pool
function setupPoolEventListeners(poolInstance) {
  if (!poolInstance) return;
  
  // PostgreSQL pool is ready to use
  poolInstance.on('connect', (client) => {
    console.log('✅ Connected to PostgreSQL database:', process.env.DB_NAME);
    
    // Test query to verify connection and schema
    client.query('SELECT current_database(), current_schema(), version()', (err, result) => {
      if (!err && result.rows.length > 0) {
        console.log('📊 Database context:', {
          database: result.rows[0].current_database,
          schema: result.rows[0].current_schema,
          version: result.rows[0].version.split(' ')[0] + ' ' + result.rows[0].version.split(' ')[1]
        });
      }
    });
    
    // Test if production table exists
    client.query('SELECT COUNT(*) as count FROM __production', (err, result) => {
      if (!err && result.rows.length > 0) {
        console.log('✅ __production table accessible, total rows:', result.rows[0].count);
      } else if (err) {
        console.error('❌ Cannot access __production table:', err.message);
      }
    });
  });

  // Handle pool errors
  poolInstance.on('error', (err) => {
    console.error('❌ PostgreSQL pool error:', err);
  });
}

// Funcție async pentru inițializare pool (funcționează cu sau fără SSH tunnel)
async function initializePool() {
  if (isInitialized && pool) {
    console.log('✅ Pool already initialized, reusing existing connection');
    return pool;
  }
  if (useSSHTunnel) {
    console.log('🔐 Utilizare SSH Tunnel pentru PostgreSQL...');
    try {
      const tunnelPort = await createSSHTunnel();
      console.log(`✅ SSH Tunnel stabilit pe portul ${tunnelPort}`);
      
      // Store the tunnel port for later reuse
      activeTunnelPort = tunnelPort;
      
      // Actualizează configurația pentru a folosi tunnel-ul
      dbConfig = {
        ...dbConfig,
        host: '127.0.0.1',
        port: tunnelPort,
        ssl: false // Nu mai avem nevoie de SSL prin tunnel
      };
      
      console.log('🔌 Conectare la PostgreSQL prin SSH tunnel...');
    } catch (error) {
      console.error('❌ Eroare la crearea SSH tunnel:', error);
      throw error;
    }
  } else {
    console.log('🔌 Conectare directă la PostgreSQL (fără SSH tunnel)...');
  }
    // Create PostgreSQL connection pool
  pool = new Pool(dbConfig);
  
  // 🔥 CRITICAL: Mark as initialized IMMEDIATELY after pool creation
  isInitialized = true;
  
  console.log('🔥 CRITICAL: pool variable set to:', pool ? 'VALID POOL OBJECT' : 'NULL');
  console.log('🔥 CRITICAL: isInitialized set to:', isInitialized);
  
  // Adaugă event listeners
  setupPoolEventListeners(pool);
  
  // ✅ Pool-ul este acum disponibil pentru toate apelurile viitoare
  console.log('✅ Database pool initialized and ready to use');
    return pool;
}

// 🆕 Function to initialize production_arts_v2 pool for image retrieval
async function initializeProductionPool() {
  if (isProductionPoolInitialized && productionPool) {
    console.log('✅ Production pool already initialized, reusing existing connection');
    return productionPool;
  }
  console.log('🔌 Creating secondary connection to production database...');
  
  // Use environment variable or fallback to 'production_arts'
  const productionDbName = process.env.PRODUCTION_DB_NAME || 'production_arts';
  console.log(`   📁 Target database: ${productionDbName}`);
  
  const productionDbConfig = {
    ...dbConfig,
    database: productionDbName, // Different database name from env
    max: 10, // Smaller pool size for secondary connection
  };

  productionPool = new Pool(productionDbConfig);
  isProductionPoolInitialized = true;
    productionPool.on('connect', (client) => {
    console.log(`✅ Connected to production database: ${productionDbName}`);
    
    client.query('SELECT current_database(), current_schema()', (err, result) => {
      if (!err && result.rows.length > 0) {
        console.log('📊 Production database context:', {
          database: result.rows[0].current_database,
          schema: result.rows[0].current_schema
        });
      }
    });
  });

  productionPool.on('error', (err) => {
    console.error('❌ Production PostgreSQL pool error:', err);
  });
  
  console.log('✅ Production database pool initialized');
  return productionPool;
}

// ❌ ELIMINAT: Nu mai creăm pool-ul aici automat pentru non-SSH
// Pool-ul va fi creat când se apelează initializePool() din index.js
// Acest lucru asigură că pool-ul este gata când routele îl folosesc

// Pentru SSH tunnel sau conexiune directă, exportăm ÎNTOTDEAUNA un wrapper
// care garantează că pool-ul este inițializat înainte de utilizare
let initializationPromise = null;

const ensurePoolInitialized = async () => {
  console.log(`🔍 ensurePoolInitialized called - pool exists: ${!!pool}, isInitialized: ${isInitialized}`);
  
  if (pool && isInitialized) {
    console.log('✅ Pool already available');
    return pool;
  }
  
  // Dacă inițializarea e în curs, așteptăm
  if (initializationPromise) {
    console.log('⏳ Waiting for initialization in progress...');
    await initializationPromise;
    return pool;
  }
  
  // Dacă nu e inițializat deloc, așteptăm un timp scurt și reîncercăm
  console.log('⏳ Pool not ready yet, waiting...');
  let attempts = 0;
  while ((!pool || !isInitialized) && attempts < 50) { // 50 * 100ms = 5 secunde max
    await new Promise(resolve => setTimeout(resolve, 100));
    attempts++;
    if (attempts % 10 === 0) {
      console.log(`⏳ Still waiting... attempt ${attempts}/50, pool: ${!!pool}, isInitialized: ${isInitialized}`);
    }
  }
  
  if (!pool || !isInitialized) {
    console.error('❌ Pool initialization timeout!');
    throw new Error('Database pool initialization timeout. Pool was not initialized within 5 seconds.');
  }
  
  console.log('✅ Pool became available after waiting');
  return pool;
};

const poolWrapper = {
  query: async (...args) => {
    const p = await ensurePoolInitialized();
    return p.query(...args);
  },
  connect: async (...args) => {
    const p = await ensurePoolInitialized();
    return p.connect(...args);
  },
  end: async (...args) => {
    if (!pool) {
      return Promise.resolve();
    }
    return pool.end(...args);
  },
  on: (event, handler) => {
    if (!pool) {
      console.warn('Pool not initialized yet, event listener will be attached after initialization');
      ensurePoolInitialized().then(p => {
        if (p) p.on(event, handler);
      });
      return;
    }
    return pool.on(event, handler);
  }
};

// Export wrapper for both SSH and direct connections
module.exports = poolWrapper;
module.exports.initializePool = async () => {
  if (pool && isInitialized) {
    console.log('ℹ️ Pool already initialized, returning existing pool');
    return pool;
  }
  if (!initializationPromise) {
    initializationPromise = initializePool();
  }
  await initializationPromise;
  return pool;
};
module.exports.getPool = () => pool;

// 🆕 Export production pool functions
module.exports.initializeProductionPool = initializeProductionPool;
module.exports.getProductionPool = () => productionPool;

// 🆕 Export tunnel information
module.exports.getTunnelPort = () => activeTunnelPort;
module.exports.isTunnelActive = () => useSSHTunnel && activeTunnelPort !== null;
