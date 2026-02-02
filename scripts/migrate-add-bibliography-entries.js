/**
 * Migration Script: Add bibliography_entries column to __production table
 * 
 * This script adds a JSONB column to store structured bibliography data.
 * It supports both direct connection and SSH tunnel.
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { Client } = require('pg');
const { createTunnel } = require('tunnel-ssh');
const fs = require('fs');

// SSH Tunnel Configuration
const sshConfig = {
  host: process.env.SSH_HOST,
  port: parseInt(process.env.SSH_PORT) || 22,
  username: process.env.SSH_USER,
  privateKey: process.env.SSH_KEY_PATH ? fs.readFileSync(process.env.SSH_KEY_PATH) : undefined,
  password: process.env.SSH_PASSWORD
};

// Database Configuration
const dbConfig = {
  host: process.env.USE_SSH === 'true' ? 'localhost' : process.env.DB_HOST,
  port: process.env.USE_SSH === 'true' ? parseInt(process.env.SSH_LOCAL_PORT) || 5433 : parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD
};

// Tunnel configuration for SSH
const tunnelConfig = {
  autoClose: true
};

const forwardConfig = {
  srcAddr: '127.0.0.1',
  srcPort: parseInt(process.env.SSH_LOCAL_PORT) || 5433,
  dstAddr: process.env.DB_HOST,
  dstPort: parseInt(process.env.DB_PORT) || 5432
};

async function runMigration() {
  let tunnel = null;
  let client = null;

  try {
    // Create SSH tunnel if needed
    if (process.env.USE_SSH === 'true') {
      console.log('🔐 Creating SSH tunnel...');
      [tunnel, client] = await createTunnel(tunnelConfig, sshConfig, dbConfig, forwardConfig);
      console.log('✅ SSH tunnel established');
    } else {
      console.log('🔌 Connecting directly to database...');
      client = new Client(dbConfig);
      await client.connect();
      console.log('✅ Connected to database');
    }

    // Check if column already exists
    console.log('\n📋 Checking if bibliography_entries column exists...');
    const checkQuery = `
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = '__production' 
      AND column_name = 'bibliography_entries';
    `;
    
    const checkResult = await client.query(checkQuery);
    
    if (checkResult.rows.length > 0) {
      console.log('ℹ️  Column bibliography_entries already exists, skipping creation');
    } else {
      // Add the column
      console.log('➕ Adding bibliography_entries column...');
      const addColumnQuery = `
        ALTER TABLE __production 
        ADD COLUMN bibliography_entries JSONB;
      `;
      
      await client.query(addColumnQuery);
      console.log('✅ Column added successfully');

      // Add comment
      console.log('📝 Adding column comment...');
      const commentQuery = `
        COMMENT ON COLUMN __production.bibliography_entries IS 
        'Structured bibliography entries as JSON array. Each entry contains: article_title, publication_title, author, year, link';
      `;
      
      await client.query(commentQuery);
      console.log('✅ Comment added');

      // Create index for better performance
      console.log('🔍 Creating GIN index for JSON queries...');
      const indexQuery = `
        CREATE INDEX IF NOT EXISTS idx_production_bibliography_entries 
        ON __production USING gin (bibliography_entries);
      `;
      
      await client.query(indexQuery);
      console.log('✅ Index created');
    }

    // Verify the column
    console.log('\n🔍 Verifying column...');
    const verifyQuery = `
      SELECT 
        column_name, 
        data_type, 
        is_nullable
      FROM information_schema.columns 
      WHERE table_name = '__production' 
      AND column_name = 'bibliography_entries';
    `;
    
    const verifyResult = await client.query(verifyQuery);
    
    if (verifyResult.rows.length > 0) {
      const col = verifyResult.rows[0];
      console.log('✅ Column verified:');
      console.log(`   - Name: ${col.column_name}`);
      console.log(`   - Type: ${col.data_type}`);
      console.log(`   - Nullable: ${col.is_nullable}`);
    }

    // Check for any existing bibliography text data
    console.log('\n📊 Checking for existing bibliography text data...');
    const dataCheckQuery = `
      SELECT COUNT(*) as count
      FROM __production 
      WHERE bibliography IS NOT NULL 
      AND bibliography != '';
    `;
    
    const dataCheckResult = await client.query(dataCheckQuery);
    const count = parseInt(dataCheckResult.rows[0].count);
    
    if (count > 0) {
      console.log(`ℹ️  Found ${count} productions with existing bibliography text`);
      console.log('💡 Note: Existing bibliography text is preserved in the "bibliography" column');
      console.log('   Users can manually migrate this data to the new structured format');
    } else {
      console.log('ℹ️  No existing bibliography text data found');
    }

    console.log('\n✅ Migration completed successfully!');
    console.log('\n📋 Summary:');
    console.log('   - Added bibliography_entries JSONB column');
    console.log('   - Added column comment');
    console.log('   - Created GIN index for performance');
    console.log('   - Verified column structure');

  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    // Cleanup
    if (client) {
      await client.end();
      console.log('\n🔌 Database connection closed');
    }
    
    if (tunnel) {
      tunnel.close();
      console.log('🔐 SSH tunnel closed');
    }
  }
}

// Run the migration
console.log('🚀 Starting bibliography_entries column migration...\n');
runMigration();
