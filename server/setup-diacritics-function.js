const pool = require('./config/database');

async function setupDiacriticsFunction() {
  try {
    console.log('🔧 Setting up diacritics normalization function...');
    
    // Create or replace the normalize_text function
    const normalizeFunction = `
      CREATE OR REPLACE FUNCTION normalize_text(input_text TEXT) 
      RETURNS TEXT AS $$
      BEGIN
        IF input_text IS NULL THEN
          RETURN NULL;
        END IF;
        
        -- Convert to lowercase and remove diacritics
        RETURN LOWER(
          REPLACE(
            REPLACE(
              REPLACE(
                REPLACE(
                  REPLACE(
                    REPLACE(
                      REPLACE(
                        REPLACE(
                          REPLACE(
                            REPLACE(
                              REPLACE(
                                REPLACE(
                                  REPLACE(
                                    REPLACE(
                                      REPLACE(
                                        REPLACE(
                                          REPLACE(
                                            REPLACE(
                                              REPLACE(
                                                REPLACE(
                                                  REPLACE(
                                                    REPLACE(
                                                      REPLACE(
                                                        REPLACE(
                                                          REPLACE(
                                                            REPLACE(
                                                              REPLACE(
                                                                REPLACE(
                                                                  REPLACE(
                                                                    REPLACE(
                                                                      REPLACE(
                                                                        REPLACE(
                                                                          REPLACE(
                                                                            REPLACE(
                                                                              REPLACE(
                                                                                REPLACE(
                                                                                  REPLACE(
                                                                                    REPLACE(
                                                                                      REPLACE(
                                                                                        REPLACE(
                                                                                          REPLACE(
                                                                                            REPLACE(
                                                                                              REPLACE(
                                                                                                REPLACE(
                                                                                                  REPLACE(
                                                                                                    REPLACE(
                                                                                                      REPLACE(
                                                                                                        REPLACE(input_text, 'ă', 'a'),
                                                                                                        'â', 'a'),
                                                                                                      'î', 'i'),
                                                                                                    'ì', 'i'),
                                                                                                  'í', 'i'),
                                                                                                'ï', 'i'),
                                                                                              'ș', 's'),
                                                                                            'ş', 's'),
                                                                                          'ț', 't'),
                                                                                        'ţ', 't'),
                                                                                      'ç', 'c'),
                                                                                    'ñ', 'n'),
                                                                                  'é', 'e'),
                                                                                'è', 'e'),
                                                                              'ê', 'e'),
                                                                            'ë', 'e'),
                                                                          'á', 'a'),
                                                                        'à', 'a'),
                                                                      'ã', 'a'),
                                                                    'ä', 'a'),
                                                                  'å', 'a'),
                                                                'ó', 'o'),
                                                              'ò', 'o'),
                                                            'ô', 'o'),
                                                          'õ', 'o'),
                                                        'ö', 'o'),
                                                      'ø', 'o'),
                                                    'ú', 'u'),
                                                  'ù', 'u'),
                                                'û', 'u'),
                                              'ü', 'u'),
                                            'ý', 'y'),
                                          'ÿ', 'y'),
                                        'ž', 'z'),
                                      'ź', 'z'),
                                    'ż', 'z'),
                                  'ć', 'c'),
                                'č', 'c'),
                              'ď', 'd'),
                            'đ', 'd'),
                          'ğ', 'g'),
                        'ħ', 'h'),
                      'ĵ', 'j'),
                    'ķ', 'k'),
                  'ĺ', 'l'),
                'ł', 'l'),
              'ń', 'n'),
            'ň', 'n'),
          'ř', 'r'),
        'š', 's'),
      'ť', 't'),
    'ů', 'u'),
  'ž', 'z')
        );
      END;
      $$ LANGUAGE plpgsql IMMUTABLE;
    `;
    
    await pool.query(normalizeFunction);
    
    console.log('✅ Diacritics normalization function created successfully!');
    
    // Test the function
    const testResult = await pool.query("SELECT normalize_text('Ștefan Îmbunătățire') as normalized");
    console.log('🧪 Test result:', testResult.rows[0].normalized);
    
    return { success: true, message: 'Diacritics function setup completed' };
    
  } catch (error) {
    console.error('❌ Error setting up diacritics function:', error);
    return { success: false, error: error.message };
  }
}

// Run if called directly
if (require.main === module) {
  setupDiacriticsFunction().then(result => {
    console.log(result);
    process.exit(result.success ? 0 : 1);
  });
}

module.exports = { setupDiacriticsFunction };