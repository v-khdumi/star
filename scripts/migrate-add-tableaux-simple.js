/**
 * Database Migration Script - Add tableaux column
 * Runs through SSH tunnel (requires backend to be running)
 */

require('dotenv').config();
const { Client } = require('pg');

async function runMigration() {
  console.log('🔄 Starting migration: Add tableaux column to __production table...\n');
  
  // Check if SSH tunnel is configured
  const useSshTunnel = process.env.USE_SSH_TUNNEL === 'true';
  
  if (!useSshTunnel) {
    console.log('❌ SSH tunnel is not enabled in .env');
    console.log('⚠️  Set USE_SSH_TUNNEL=true and restart the backend first.\n');
    process.exit(1);
  }
    console.log('⚠️  IMPORTANT: This script requires the backend to be running!');
  console.log('   The backend creates the SSH tunnel that this script needs.\n');
  console.log('📝 Make sure you have started the backend with:');
  console.log('   cd "c:\\Users\\aadmin\\Downloads\\APLICATIA-VECHE\\STAR\\frontend\\server" ; node index.js\n');
  
  // Wait for user confirmation
  console.log('Press Ctrl+C to cancel or wait 3 seconds to continue...\n');
  await new Promise(resolve => setTimeout(resolve, 3000));
  
  // Configure connection based on SSH tunnel usage
  let connectionConfig;
  
  if (useSshTunnel) {
    // When using SSH tunnel, connect to localhost on the tunnel port
    // The backend maps the remote DB to a local port (usually dynamic)
    // We'll try common tunnel ports: 5433, 5434, 15432, or fall back to 5432
    const tunnelPort = parseInt(process.env.SSH_LOCAL_PORT) || 5433;
    
    console.log('🔒 SSH Tunnel mode detected');
    console.log('   Connecting to: localhost:' + tunnelPort);
    console.log('   (Backend must be running to provide SSH tunnel)\n');
    
    connectionConfig = {
      host: '127.0.0.1', // Always localhost when using tunnel
      port: tunnelPort,
      database: process.env.DB_NAME || 'REDACTED_v2',
      user: process.env.DB_USER || 'REDACTED',
      password: process.env.DB_PASSWORD,
      ssl: false // No SSL through tunnel
    };
  } else {
    // Direct connection (no SSH tunnel)
    console.log('🔓 Direct connection mode');
    console.log('   Connecting to: ' + (process.env.DB_HOST || 'localhost') + ':' + (process.env.DB_PORT || 5432) + '\n');
    
    connectionConfig = {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME || 'REDACTED_v2',
      user: process.env.DB_USER || 'REDACTED',
      password: process.env.DB_PASSWORD,
      ssl: process.env.DB_SSL === 'true' ? {
        rejectUnauthorized: false,
        require: true
      } : false
    };
  }
  
  const client = new Client(connectionConfig);  
  try {
    console.log('🔌 Connecting to database...');
    if (useSshTunnel) {
      console.log('   Mode: SSH Tunnel');
      console.log('   Host: ' + connectionConfig.host);
      console.log('   Port: ' + connectionConfig.port);
    } else {
      console.log('   Mode: Direct Connection');
      console.log('   Host: ' + connectionConfig.host);
      console.log('   Port: ' + connectionConfig.port);
    }
    console.log('   Database: ' + connectionConfig.database);
    console.log('   User: ' + connectionConfig.user + '\n');
    
    await client.connect();
    console.log('✅ Connected successfully!\n');
    
    // Check if column already exists
    console.log('🔍 Checking if tableaux column exists...');
    const checkResult = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = '__production' 
        AND column_name = 'tableaux'
    `);
    
    if (checkResult.rows.length > 0) {
      console.log('✅ Column "tableaux" already exists in __production table.');
      console.log('   No migration needed.\n');
    } else {
      console.log('➕ Column does not exist. Adding it now...\n');
      
      // Add the column
      await client.query(`
        ALTER TABLE __production 
        ADD COLUMN tableaux VARCHAR(50)
      `);
      
      console.log('✅ Successfully added "tableaux" column to __production table!\n');
      
      // Add comment
      await client.query(`
        COMMENT ON COLUMN __production.tableaux 
        IS 'Number of tableaux or scenes in the production'
      `);
      
      console.log('✅ Added column comment.\n');
    }
    
    // Verify the column
    console.log('🔍 Verifying column structure...');
    const verifyResult = await client.query(`
      SELECT 
        column_name, 
        data_type, 
        character_maximum_length,
        is_nullable
      FROM information_schema.columns
      WHERE table_name = '__production' 
        AND column_name IN ('acts', 'tableaux')
      ORDER BY ordinal_position
    `);
    
    console.log('\n📊 Production structure fields:');
    console.log('┌─────────────┬───────────────┬────────┬──────────┐');
    console.log('│ Column      │ Type          │ Length │ Nullable │');
    console.log('├─────────────┼───────────────┼────────┼──────────┤');
    
    verifyResult.rows.forEach(row => {
      const col = row.column_name.padEnd(11);
      const type = row.data_type.padEnd(13);
      const length = (row.character_maximum_length || '-').toString().padEnd(6);
      const nullable = row.is_nullable.padEnd(8);
      console.log(`│ ${col} │ ${type} │ ${length} │ ${nullable} │`);
    });
    
    console.log('└─────────────┴───────────────┴────────┴──────────┘\n');
    
    console.log('✅ Migration completed successfully!\n');
    console.log('📝 Next steps:');
    console.log('   1. The form is already updated to use this field');
    console.log('   2. Test creating/editing a production');
    console.log('   3. Verify the "Tablouri" field saves correctly\n');
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    
    if (error.message.includes('ECONNREFUSED')) {
      console.error('\n💡 Connection refused. This usually means:');
      console.error('   1. The backend is not running (no SSH tunnel)');
      console.error('   2. Or the SSH tunnel port is wrong\n');
      console.error('🔧 Solution:');
      console.error('   Start the backend first with:');
      console.error('   cd "c:\\Users\\aadmin\\Downloads\\APLICATIA-VECHE\\STAR\\frontend\\server" ; node index.js\n');
    } else if (error.message.includes('timeout')) {
      console.error('\n💡 Connection timeout. Check:');
      console.error('   1. Backend is running and SSH tunnel is active');
      console.error('   2. .env has correct DB_HOST and DB_PORT\n');
    }
    
    process.exit(1);
  } finally {
    await client.end();
    console.log('🔌 Database connection closed.\n');
  }
}

// Run the migration
runMigration().catch(error => {
  console.error('💥 Unexpected error:', error);
  process.exit(1);
});
