// Database schema analysis for form field mapping
const pool = require('./config/database');

async function analyzeFormFieldMapping() {
  const client = await pool.connect();
  
  try {
    console.log('🔍 FORM FIELDS vs DATABASE COLUMNS ANALYSIS');
    console.log('================================================\n');    // Define the main tables and their corresponding forms
    const formTableMappings = {
      '__person': {
        formName: 'PersonForm',
        formPath: 'src/components/persons/PersonForm.new.js',
        expectedFields: [
          'id', 'first_name', 'last_name', 'other_names', 'qualification', 
          'profession', 'birth_date', 'death_date', 'birth_place', 'death_place',
          'birth_year', 'death_year', 'nationality', 'countries_of_activity',
          'biography', 'description', 'wikipedia_url', 'imdb_url', 'cinemagia_profil',
          'image_url', 'awards', 'education', 'career_highlights', 'sex', 'is_active',
          'image_source_type', 'selected_gallery_image_id', 'profile_image_from_gallery',
          'institution_id', 'created_at', 'updated_at'
        ]
      },
      '__work': {
        formName: 'WorkForm',
        formPath: 'src/components/works/WorkForm.js',
        expectedFields: [
          'id', 'title', 'subtitle', 'category', 'genre', 'language', 'original_language',
          'year_composed', 'year_first_performed', 'duration', 'acts', 'tableaux', 
          'parts', 'movements', 'description', 'synopsis', 'notes', 'is_active',
          'image_url', 'authors', 'institution_id', 'created_at', 'updated_at'
        ]
      },
      '__production': {
        formName: 'ProductionForm',
        formPath: 'src/components/productions/ProductionForm.js',
        expectedFields: [
          'id', 'title', 'subtitle', 'work_id', 'institution_id', 'premiere_date',
          'closing_date', 'season', 'director', 'cast', 'creative_team', 'synopsis',
          'notes', 'poster_url', 'is_active', 'created_at', 'updated_at'
        ]
      },
      '__institution': {
        formName: 'InstitutionForm', 
        formPath: 'src/components/institutions/InstitutionForm.js',
        expectedFields: [
          'id', 'name', 'type', 'description', 'address', 'city', 'county', 'country',
          'postal_code', 'phone', 'email', 'website', 'founded_year', 'image_url',
          'is_active', 'created_at', 'updated_at'
        ]
      }
    };

    for (const [tableName, config] of Object.entries(formTableMappings)) {
      console.log(`\n📋 ${config.formName} ↔ ${tableName}`);
      console.log('─'.repeat(60));

      try {
        // Check if table exists and get its structure
        const tableExists = await client.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = $1
          )
        `, [tableName]);

        if (!tableExists.rows[0].exists) {
          console.log(`❌ Table ${tableName} does not exist in database`);
          continue;
        }

        // Get actual columns from database
        const columnsResult = await client.query(`
          SELECT 
            column_name, 
            data_type, 
            is_nullable,
            column_default,
            character_maximum_length
          FROM information_schema.columns 
          WHERE table_schema = 'public' 
            AND table_name = $1
          ORDER BY ordinal_position
        `, [tableName]);

        const actualColumns = columnsResult.rows.map(row => row.column_name);
        const expectedColumns = config.expectedFields;

        console.log(`✅ Table exists with ${actualColumns.length} columns`);
        
        // Find missing columns (in expected but not in database)
        const missingColumns = expectedColumns.filter(field => !actualColumns.includes(field));
        if (missingColumns.length > 0) {
          console.log(`\n⚠️  MISSING COLUMNS (${missingColumns.length}):`);
          missingColumns.forEach(col => console.log(`   - ${col}`));
        }

        // Find extra columns (in database but not expected)
        const extraColumns = actualColumns.filter(col => !expectedColumns.includes(col));
        if (extraColumns.length > 0) {
          console.log(`\n📎 EXTRA COLUMNS (${extraColumns.length}):`);
          extraColumns.forEach(col => console.log(`   + ${col}`));
        }

        // Show column details for key fields
        console.log(`\n🔍 COLUMN DETAILS:`);
        columnsResult.rows.forEach(col => {
          const nullable = col.is_nullable === 'YES' ? '(nullable)' : '(required)';
          const maxLen = col.character_maximum_length ? `[max:${col.character_maximum_length}]` : '';
          const isExpected = expectedColumns.includes(col.column_name) ? '✓' : '?';
          
          console.log(`   ${isExpected} ${col.column_name.padEnd(30)} ${col.data_type}${maxLen} ${nullable}`);
        });

        // Check sample data
        const countResult = await client.query(`SELECT COUNT(*) as count FROM ${tableName}`);
        console.log(`\n📊 Records in table: ${countResult.rows[0].count}`);

        if (parseInt(countResult.rows[0].count) > 0) {
          // Get sample record to see actual data
          const sampleResult = await client.query(`
            SELECT * FROM ${tableName} 
            WHERE id IS NOT NULL 
            ORDER BY id DESC 
            LIMIT 1
          `);
          
          if (sampleResult.rows.length > 0) {
            const record = sampleResult.rows[0];
            const nonNullFields = Object.entries(record)
              .filter(([key, value]) => value !== null && value !== '')
              .slice(0, 8); // Show first 8 non-null fields
            
            console.log(`📄 Sample record fields with data:`);
            nonNullFields.forEach(([key, value]) => {
              let displayValue = value;
              if (typeof value === 'string' && value.length > 40) {
                displayValue = value.substring(0, 37) + '...';
              }
              console.log(`   ${key}: "${displayValue}"`);
            });
          }
        }

      } catch (error) {
        console.error(`❌ Error analyzing ${tableName}:`, error.message);
      }
    }

    // Summary of potential issues
    console.log('\n\n🎯 SUMMARY & RECOMMENDATIONS');
    console.log('================================');
    console.log('Based on this analysis, you should:');
    console.log('1. ✅ Check forms have all database columns available for editing');
    console.log('2. ✅ Ensure database columns are displayed in ProfileModals');
    console.log('3. ✅ Verify all form submissions map correctly to database fields');
    console.log('4. ✅ Add missing columns to database if forms expect them');
    console.log('5. ✅ Update forms to handle extra database columns if needed');

  } catch (error) {
    console.error('❌ Analysis error:', error);
  } finally {
    client.release();
  }
}

// Run analysis
analyzeFormFieldMapping()
  .then(() => {
    console.log('\n✅ Analysis complete!');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Analysis failed:', error);
    process.exit(1);
  });
