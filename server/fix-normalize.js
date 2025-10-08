const pool = require('./config/database');

async function createFunction() {
  const sql = `
    CREATE OR REPLACE FUNCTION normalize_text(input_text TEXT)
    RETURNS TEXT AS $$
    BEGIN
      IF input_text IS NULL THEN
        RETURN NULL;
      END IF;
      
      RETURN LOWER(
        TRANSLATE(
          input_text,
          'ĂăÂâÎîȘșŞşȚțŢţÀàÁáÄäÇçÈèÉéËëÌìÍíÏïÑñÒòÓóÖöÙùÚúÜüÝýĄąĆćĘęŁłŃńŚśŹźŻż',
          'aaaaiissssttoaaaaaacceeeeiiiinnooooouuuuraaaccelnsszz'
        )
      );
    END;
    $$ LANGUAGE plpgsql IMMUTABLE;
  `;
  
  try {
    await pool.query(sql);
    console.log('✅ Function created successfully!');
    
    // Test it
    const test = await pool.query("SELECT normalize_text('Încercăm să normalizăm') as result");
    console.log('🧪 Test:', test.rows[0].result);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    process.exit(0);
  }
}

createFunction();
