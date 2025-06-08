const { Pool } = require('pg');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Debug only
const debugConnectionInfo = () => {
  console.log('DB Connection Info:', {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER
  });
};

// Setup PostgreSQL environment variables
process.env.PGHOST = process.env.DB_HOST;
process.env.PGUSER = process.env.DB_USER;
process.env.PGPASSWORD = process.env.DB_PASSWORD;
process.env.PGDATABASE = process.env.DB_NAME;
process.env.PGPORT = process.env.DB_PORT;
process.env.PGSSLMODE = process.env.DB_SSL === 'true' ? 'require' : 'disable';

// Debug message for database connection details
console.log('DEBUG DB CONNECT:', {
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD ? '***' + process.env.PGPASSWORD.slice(-3) : undefined,
  host: process.env.PGHOST,
  database: process.env.PGDATABASE,
  port: process.env.PGPORT,
  sslmode: process.env.PGSSLMODE
});

// Create a PostgreSQL connection pool
const pool = new Pool({
  // Using environment variables by default, no need to specify them
  // They will be used in this order: PGUSER, PGHOST, PGPASSWORD, PGDATABASE, PGPORT
  ssl: process.env.PGSSLMODE === 'require' ? {
    rejectUnauthorized: false, // Pentru conexiuni Azure, utilizăm SSL dar fără verificare strictă a certificatelor
  } : false,
  // Adăugăm un timeout mai lung pentru conectare
  connectionTimeoutMillis: 30000, // 30 secunde timeout
  idleTimeoutMillis: 30000, // 30 secunde timeout pentru conexiuni inactive
  max: 10, // Maximum number of clients in the pool
  connectionAttempts: 5 // Numărul de încercări de conectare
});

// Test database connection on startup
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('Error connecting to database:', err);

    // Provide more specific error messages for common issues
    if (err.code === 'ETIMEDOUT') {
      console.error(`
╔═════════════════════════════════════════════════════════════════════════════╗
║ CONNECTION TIMEOUT ERROR - Most likely a firewall is blocking the connection ║
║                                                                             ║
║ 1. Make sure your IP address is allowed in Azure PostgreSQL firewall rules   ║
║ 2. Check that port ${process.env.DB_PORT} is correct (Azure PostgreSQL usually uses 5432)   ║
║ 3. Run 'node test-connection.js' for detailed diagnostics                   ║
╚═════════════════════════════════════════════════════════════════════════════╝`);
    } else if (err.code === 'ENOTFOUND') {
      console.error(`
╔═════════════════════════════════════════════════════════════════════════════╗
║ HOST NOT FOUND ERROR - The database hostname cannot be resolved             ║
║                                                                             ║
║ 1. Check if '${process.env.DB_HOST}' is correct                            ║
║ 2. Make sure your DNS is working properly                                   ║
║ 3. Run 'node test-connection.js' for detailed diagnostics                   ║
╚═════════════════════════════════════════════════════════════════════════════╝`);
    } else if (err.message.includes('password authentication failed')) {
      console.error(`
╔═════════════════════════════════════════════════════════════════════════════╗
║ AUTHENTICATION ERROR - Username or password is incorrect                    ║
║                                                                             ║
║ 1. Check that username '${process.env.DB_USER}' is correct                 ║
║ 2. Verify your password is correct                                          ║
║ 3. Run 'node test-connection.js' for detailed diagnostics                   ║
╚═════════════════════════════════════════════════════════════════════════════╝`);
    }
    
    console.error('Failed to connect to PostgreSQL database. Server may not function correctly without a database connection.');
  } else {
    console.log('Successfully connected to PostgreSQL database at:', res.rows[0].now);
  }
});

/**
 * Execute a query with parameters
 * @param {string} text - SQL query text
 * @param {Array} params - Query parameters
 * @returns {Promise} - Query result
 */
const query = async (text, params) => {
  const start = Date.now();
    try {
    // For better debugging, log parameterized queries
    const paramDebug = Array.isArray(params) 
      ? params.map((p, i) => `$${i+1}=${typeof p === 'object' ? JSON.stringify(p) : p}`).join(', ')
      : 'no params';
    
    console.log(`Executing query: ${text.replace(/\s+/g, ' ').trim()} | Params: ${paramDebug}`);
    
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log(`Query completed in ${duration}ms with ${res.rowCount} rows affected`);
    return res;
  } catch (err) {
    const duration = Date.now() - start;
    
    // Enhanced error logging for transaction-related errors
    if (err.code === '25P02') {  // current transaction is aborted
      console.error(`TRANSACTION ERROR: Current transaction is aborted. This typically happens when a previous SQL operation in the same transaction has failed, but the transaction wasn't properly rolled back.`);
      console.error(`Failed query text: ${text.replace(/\s+/g, ' ').trim()}`);
      console.error(`Query parameters: ${JSON.stringify(params)}`);
      console.error(`Stack trace: ${new Error().stack}`);
    } else {
      console.error(`Query failed after ${duration}ms:`, { 
        text: text.replace(/\s+/g, ' ').trim(), 
        params, 
        error: err.message,
        code: err.code,
        detail: err.detail,
        hint: err.hint,
        position: err.position
      });
    }
    
    // Provide more descriptive error messages for common database errors
    if (err.code === '23505') { // Unique violation
      err.message = `Duplicate entry: ${err.detail || err.message}`;
    } else if (err.code === '23503') { // Foreign key violation
      err.message = `Reference error: ${err.detail || err.message}`;
    } else if (err.code === '23502') { // Not null violation
      err.message = `Required field missing: ${err.detail || err.message}`;
    } else if (err.code === '42P01') { // Undefined table
      err.message = `Table does not exist: ${err.message}`;
    } else if (err.code === '42703') { // Undefined column
      err.message = `Column does not exist: ${err.message}`;
    } else if (err.code === '25P02') { // Current transaction is aborted
      err.message = `Database transaction error: A previous operation failed. Please try again.`;
    }
    
    throw err;
  }
};

/**
 * Get a client from the pool for transactions
 * @returns {Promise} - Client object
 */
const getClient = async () => {
  const client = await pool.connect();
  const originalQuery = client.query;
  const release = client.release;
  
  // Count number of seconds the client has been checked out
  const timeout = setTimeout(() => {
    console.error('A client has been checked out for more than 5 seconds!');
    console.error(new Error().stack);
  }, 5000);
  
  // Monkey patch the query method to keep track of queries
  client.query = (...args) => {
    return originalQuery.apply(client, args);
  };
  
  client.release = () => {
    // Clear timeout and reset query method
    clearTimeout(timeout);
    client.query = originalQuery;
    client.release = release;
    return release.apply(client);
  };
  
  return client;
};

/**
 * Common CRUD operations for database tables
 */
const crud = {
  /**
   * Find all records from a table with optional filtering
   * @param {string} table - Table name
   * @param {Object} options - Query options (filter, sort, limit, offset)
   * @returns {Promise} - Array of records
   */
  findAll: async (table, options = {}) => {
    const { 
      filter = {}, 
      sort = { column: 'created_at', order: 'DESC' },
      limit = null,
      offset = 0
    } = options;
    
    // Build WHERE clause from filters
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    
    Object.entries(filter).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        conditions.push(`${key} = $${paramIndex}`);
        params.push(value);
        paramIndex++;
      }
    });
    
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const sortClause = `ORDER BY ${sort.column} ${sort.order}`;
    const limitClause = limit ? `LIMIT ${limit}` : '';
    const offsetClause = offset ? `OFFSET ${offset}` : '';
    
    const sql = `
      SELECT * FROM ${table}
      ${whereClause}
      ${sortClause}
      ${limitClause}
      ${offsetClause}
    `;
    
    const result = await query(sql, params);
    return result.rows;
  },
  
  /**
   * Find a record by ID
   * @param {string} table - Table name
   * @param {number|string} id - Record ID
   * @returns {Promise} - Record or null if not found
   */
  findById: async (table, id) => {
    const sql = `SELECT * FROM ${table} WHERE id = $1`;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  },
  
  /**
   * Find a single record by a filter
   * @param {string} table - Table name
   * @param {Object} filter - Filter conditions
   * @returns {Promise} - Record or null if not found
   */
  findOne: async (table, filter) => {
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    
    Object.entries(filter).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        conditions.push(`${key} = $${paramIndex}`);
        params.push(value);
        paramIndex++;
      }
    });
    
    if (!conditions.length) {
      throw new Error('No filter conditions provided');
    }
    
    const whereClause = `WHERE ${conditions.join(' AND ')}`;
    const sql = `SELECT * FROM ${table} ${whereClause} LIMIT 1`;
    
    const result = await query(sql, params);
    return result.rows[0] || null;
  },
  
  /**
   * Count records with optional filtering
   * @param {string} table - Table name
   * @param {Object} filter - Filter conditions
   * @returns {Promise} - Count of records
   */
  count: async (table, filter = {}) => {
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    
    Object.entries(filter).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        conditions.push(`${key} = $${paramIndex}`);
        params.push(value);
        paramIndex++;
      }
    });
    
    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `SELECT COUNT(*) as count FROM ${table} ${whereClause}`;
    
    const result = await query(sql, params);
    return parseInt(result.rows[0].count);
  },
  
  /**
   * Create a new record
   * @param {string} table - Table name
   * @param {Object} data - Record data
   * @returns {Promise} - Created record
   */
  create: async (table, data) => {
    const columns = Object.keys(data);
    const values = Object.values(data);
    
    if (!columns.length) {
      throw new Error('No data provided for creation');
    }
    
    const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
    const columnList = columns.join(', ');
    
    const sql = `
      INSERT INTO ${table} (${columnList})
      VALUES (${placeholders})
      RETURNING *
    `;
    
    const result = await query(sql, values);
    return result.rows[0];
  },
  
  /**
   * Update a record by ID
   * @param {string} table - Table name
   * @param {number|string} id - Record ID
   * @param {Object} data - Data to update
   * @returns {Promise} - Updated record
   */
  update: async (table, id, data) => {
    const columns = Object.keys(data);
    const values = Object.values(data);
    
    if (!columns.length) {
      throw new Error('No data provided for update');
    }
    
    // Remove updated_at from columns if present, since we want to always use NOW()
    const filteredColumns = columns.filter(col => col !== 'updated_at');
    const filteredValues = filteredColumns.map(col => data[col]);
    
    const setClauses = filteredColumns.map((col, i) => `${col} = $${i + 1}`).join(', ');
    filteredValues.push(id); // Add ID as the last parameter
    
    const sql = `
      UPDATE ${table}
      SET ${setClauses}, updated_at = NOW()
      WHERE id = $${filteredValues.length}
      RETURNING *
    `;
    
    const result = await query(sql, filteredValues);
    return result.rows[0] || null;
  },
  
  /**
   * Delete a record by ID
   * @param {string} table - Table name
   * @param {number|string} id - Record ID
   * @returns {Promise} - Deleted record
   */
  delete: async (table, id) => {
    const sql = `
      DELETE FROM ${table}
      WHERE id = $1
      RETURNING *
    `;
    
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  },
  
  /**
   * Execute a raw SQL query
   * @param {string} sql - SQL query
   * @param {Array} params - Query parameters
   * @returns {Promise} - Query result
   */
  raw: async (sql, params = []) => {
    const result = await query(sql, params);
    return result.rows;
  },
    /**
   * Begin a transaction
   * @returns {Object} - Transaction client
   */
  transaction: async () => {
    const client = await getClient();
    let isActive = false;

    try {
      await client.query('BEGIN');
      isActive = true;
      
      console.log('Transaction begun successfully');
      
      return {
        commit: async () => {
          if (!isActive) {
            console.warn('Attempting to commit an inactive transaction');
            client.release();
            return;
          }
          
          try {
            await client.query('COMMIT');
            console.log('Transaction committed successfully');
          } catch (commitError) {
            console.error('Error committing transaction:', commitError);
            // If commit fails, try to rollback
            try {
              await client.query('ROLLBACK');
              console.log('Transaction was rolled back after commit error');
            } catch (rollbackError) {
              console.error('Could not rollback after commit error:', rollbackError);
            }
            throw commitError;
          } finally {
            isActive = false;
            client.release();
          }
        },
        rollback: async () => {
          if (!isActive) {
            console.warn('Attempting to rollback an inactive transaction');
            client.release();
            return;
          }
          
          try {
            await client.query('ROLLBACK');
            console.log('Transaction rolled back successfully');
          } catch (rollbackError) {
            console.error('Error rolling back transaction:', rollbackError);
            throw rollbackError;
          } finally {
            isActive = false;
            client.release();
          }
        },
        query: async (text, params) => {
          if (!isActive) {
            console.warn('Attempting to execute query on an inactive transaction');
            throw new Error('Transaction is no longer active, cannot execute query');
          }
          
          const start = Date.now();
          try {
            const paramDebug = Array.isArray(params) 
              ? params.map((p, i) => `$${i+1}=${typeof p === 'object' ? JSON.stringify(p) : p}`).join(', ')
              : 'no params';
            
            console.log(`Transaction executing: ${text.replace(/\s+/g, ' ').trim()} | Params: ${paramDebug}`);
            
            const res = await client.query(text, params);
            const duration = Date.now() - start;
            console.log(`Transaction query completed in ${duration}ms with ${res.rowCount} rows affected`);
            return res;
          } catch (err) {
            const duration = Date.now() - start;
            console.error(`Transaction query failed after ${duration}ms:`, { 
              text: text.replace(/\s+/g, ' ').trim(), 
              params, 
              error: err.message,
              code: err.code
            });
            
            // Don't throw the error here - let the calling code decide what to do
            // This is important because in a transaction, one failed query shouldn't
            // necessarily cause the entire transaction to fail
            throw err;
          }
        }
      };
    } catch (err) {
      // If BEGIN fails, release the client and rethrow
      client.release();
      console.error('Failed to begin transaction:', err);
      throw err;
    }
  }
};

module.exports = {
  pool,
  query,
  getClient,
  ...crud
};