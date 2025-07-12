const pool = require('./config/database');

async function testProductionSave() {
    try {
        console.log('🧪 Testing production save with current data structure...');
        
        // Check the exact error by simulating the same request
        const testData = {
            "title": "Test Spectacol",
            "title_ro": "Test Spectacol",
            "title_en": "Test Show",
            "name_original": "Test Spectacol",
            "premiere_date": "2024-01-15",
            "end_date": null,
            "hours": null,
            "minutes": null,
            "duration": "120",
            "acts": null,
            "institution_id": 1, // Adding required institution_id
            "type_id": null,
            "genre_id": 2,
            "category_id": 1,
            "description": "Test description",
            "description_en": "Test description en",
            "notes": "Test notes",
            "notes_en": "",
            "venue": "Test Venue",
            "country": "România",
            "language_id": 4,
            "director": "Test Director",
            "production_cast": "[]",
            "image_url": "",
            "wikipedia_url": "",
            "imdb_url": "",
            "trailer_url": "",
            "official_site": "",
            "awards": "",
            "budget": null,
            "box_office": null
        };
        
        console.log('📋 Test data prepared');
        
        // Map data exactly like in the route
        const mappedData = {
            title: testData.title || testData.title_ro,
            title_ro: testData.title_ro || testData.title,
            title_en: testData.title_en || '',
            name_original: testData.original_title || testData.name_original || '',
            category_id: testData.category_id || 1,
            genre_id: testData.genre_id,
            type_id: testData.type_id,
            premiere_date: testData.premiere_date,
            premiere_year: testData.premiere_year,
            premiere_month: testData.premiere_month,
            show_date: testData.show_date !== false,
            institution_id: testData.institution_id,
            work_id: testData.work_id,
            acts: testData.acts,
            hours: testData.hours,
            minutes: testData.minutes,
            notes: testData.program_notes || testData.notes || '',
            notes_en: testData.notes_en || '',
            description: testData.synopsis || testData.description || '',
            description_en: testData.synopsis_en || testData.description_en || '',
            director: testData.director || '',
            production_cast: JSON.stringify({
                cast: testData.cast || '',
                crew: testData.crew || '',
                team_members: testData.team_members || ''
            }),
            venue: testData.venue || testData.premiere_venue || '',
            end_date: testData.closing_date || testData.end_date,
            awards: testData.awards || '',
            budget: testData.budget,
            box_office: testData.box_office,
            wikipedia_url: testData.wikipedia_url || '',
            imdb_url: testData.imdb_url || '',
            cinemagia_url: testData.cinemagia_url || '',
            trailer_url: testData.trailer_url || '',
            official_site: testData.website || testData.official_site || '',
            image_url: testData.poster_url || testData.image_url || '',
            duration: testData.duration || '',
            country: testData.country || 'România',
            language_id: testData.language_id || 4,
            // New columns
            synopsis: testData.synopsis || '',
            synopsis_en: testData.synopsis_en || '',
            premiere_venue: testData.premiere_venue || '',
            premiere_hall: testData.premiere_hall || '',
            cast_members: testData.cast || '',
            crew: testData.crew || '',
            writer: testData.writer || '',
            language: testData.language || '',
            genre: testData.genre || '',
            age_restriction: testData.age_restriction || '',
            website: testData.website || '',
            facebook: testData.facebook || '',
            instagram: testData.instagram || '',
            youtube: testData.youtube || '',
            twitter: testData.twitter || '',
            production_type: testData.production_type || '',
            closing_date: testData.closing_date || '',
            program_notes: testData.program_notes || '',
            internal_notes: testData.internal_notes || '',
            team_members: testData.team_members || '',
            created_by: 1 // Test user ID
        };
        
        console.log('✅ Data mapping successful');
        
        // Validate required fields
        if (!mappedData.title) {
            console.log('❌ Error: Production title is required');
            return;
        }

        if (!mappedData.institution_id) {
            console.log('❌ Error: Institution is required');
            return;
        }
        
        console.log('✅ Validation passed');
        
        // Test if we can insert the data
        console.log('🔍 Testing database insert...');
        
        const testInsert = `
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = '__production' 
            AND column_name IN (
                'synopsis', 'synopsis_en', 'premiere_venue', 'premiere_hall',
                'cast_members', 'crew', 'writer', 'language', 'genre', 
                'age_restriction', 'website', 'facebook', 'instagram', 
                'youtube', 'twitter', 'production_type', 'closing_date',
                'program_notes', 'internal_notes', 'team_members', 'created_by'
            )
        `;
        
        const columnCheckResult = await pool.query(testInsert);
        console.log(`📊 Found new columns: ${columnCheckResult.rows.length}/21`);
        
        columnCheckResult.rows.forEach(row => {
            console.log(`   ✅ ${row.column_name}`);
        });
        
        // Check if institution_id=1 exists
        const institutionCheck = await pool.query('SELECT id, name FROM __institution WHERE id = $1', [1]);
        if (institutionCheck.rows.length === 0) {
            console.log('❌ Institution with ID 1 does not exist');
            
            // Get first available institution
            const firstInstitution = await pool.query('SELECT id, name FROM __institution LIMIT 1');
            if (firstInstitution.rows.length > 0) {
                console.log(`✅ Using institution: ${firstInstitution.rows[0].name} (ID: ${firstInstitution.rows[0].id})`);
                mappedData.institution_id = firstInstitution.rows[0].id;
            } else {
                console.log('❌ No institutions found in database');
                return;
            }
        } else {
            console.log(`✅ Institution found: ${institutionCheck.rows[0].name}`);
        }
        
        console.log('🎯 Ready for production save test!');
        console.log('The issue is likely that institution_id is null in the frontend form.');
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await pool.end();
    }
}

testProductionSave().catch(console.error);
