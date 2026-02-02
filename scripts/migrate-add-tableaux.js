/**
 * Migration Script: Add tableaux column to __production table
 * Runs through SSH tunnel connection
 */

const pool = require('../server/config/database');

async function runMigration() {
  console.log('🔄 Starting migration: Add tableaux column...\n');
  
  let client;
  
  try {
    client = await pool.connect();
    console.log('✅ Connected to database through SSH tunnel\n');
    
    // Check if column already exists
    console.log('🔍 Checking if tableaux column already exists...');
    const checkResult = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = '__production' 
        AND column_name = 'tableaux'
    `);
    
    if (checkResult.rows.length > 0) {
      console.log('⚠️  Column "tableaux" already exists in __production table');
      console.log('✅ Migration not needed - column is already present\n');
      return;
    }
    
    console.log('📝 Column does not exist, proceeding with migration...\n');
    
    // Add tableaux column
    console.log('➕ Adding tableaux column...');
    await client.query(`
      ALTER TABLE __production 
      ADD COLUMN tableaux VARCHAR(50)
    `);
    console.log('✅ Column "tableaux" added successfully\n');
    
    // Add comment for documentation
    console.log('📝 Adding column comment...');
    await client.query(`
      COMMENT ON COLUMN __production.tableaux 
      IS 'Number of tableaux or scenes in the production'
    `);
    console.log('✅ Comment added\n');
    
    // Verify the column was added
    console.log('🔍 Verifying migration...');
    const verifyResult = await client.query(`
      SELECT 
        column_name, 
        data_type, 
        character_maximum_length,
        is_nullable
      FROM information_schema.columns
      WHERE table_name = '__production' 
        AND column_name IN ('acts', 'tableaux')
      ORDER BY column_name
    `);
    
    console.log('📊 Current structure:\n');
    console.table(verifyResult.rows);
    
    console.log('✅ Migration completed successfully!\n');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error(error);
    throw error;
    
  } finally {
    if (client) {
      client.release();
      console.log('🔌 Database connection released');
    }
    // Close the pool to allow the script to exit
    await pool.end();
  }
}

// Run migration
runMigration()
  .then(() => {
    console.log('\n✨ Migration script completed');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Migration script failed:', error.message);
    process.exit(1);
  });
