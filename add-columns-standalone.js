const { Client } = require('pg');

(async () => {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'REDACTED',
    user: process.env.DB_USER || 'REDACTED',
    password: process.env.DB_PASSWORD || 'REDACTED'
  });

  try {
    console.log('🔧 Connecting to database...');
    await client.connect();
    console.log('✅ Connected to database');

    console.log('\n🔧 Adding digital_library_url to __work...');
    await client.query('ALTER TABLE __work ADD COLUMN IF NOT EXISTS digital_library_url TEXT');
    console.log('✅ Column added to __work');

    console.log('\n🔧 Adding digital_library_url to __production...');
    await client.query('ALTER TABLE __production ADD COLUMN IF NOT EXISTS digital_library_url TEXT');
    console.log('✅ Column added to __production');

    console.log('\n🔧 Adding comments...');
    await client.query("COMMENT ON COLUMN __work.digital_library_url IS 'URL către Biblioteca Digitală pentru această lucrare'");
    await client.query("COMMENT ON COLUMN __production.digital_library_url IS 'URL către Biblioteca Digitală pentru această producție'");
    console.log('✅ Comments added');

    console.log('\n📊 Verifying columns...');
    const result = await client.query(`
      SELECT column_name, table_name, data_type 
      FROM information_schema.columns 
      WHERE table_name IN ('__work', '__production') 
      AND column_name = 'digital_library_url'
      ORDER BY table_name
    `);

    console.log('\n✅ Verification Results:');
    result.rows.forEach(row => {
      console.log(`  ✓ ${row.table_name}.${row.column_name} (${row.data_type})`);
    });

    console.log('\n🎉 All done! Columns successfully added.');
    await client.end();
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error('Stack:', error.stack);
    await client.end();
    process.exit(1);
  }
})();
