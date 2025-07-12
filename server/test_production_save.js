const axios = require('axios');

async function testProductionCreation() {
    try {
        console.log('🧪 Testing production creation...');
        
        // First, login to get a token
        const loginResponse = await axios.post('http://localhost:3001/api/auth/login', {
            email: 'test@admin.com',
            password: 'admin123'
        });
        
        if (!loginResponse.data.success) {
            throw new Error('Login failed');
        }
        
        const token = loginResponse.data.token;
        console.log('✅ Login successful');
        
        // Test production data
        const testProduction = {
            title: 'Test Spectacol Salvare',
            title_en: 'Test Save Production',
            original_title: 'Test Original Title',
            synopsis: 'Acesta este un test pentru a verifica dacă datele se salvează în baza de date PostgreSQL.',
            synopsis_en: 'This is a test to check if data is saved to PostgreSQL database.',
            director: 'Test Director',
            cast: 'Actor 1, Actor 2, Actor 3',
            crew: 'Tehnic 1, Tehnic 2',
            writer: 'Test Writer',
            venue: 'Test Theatre',
            premiere_venue: 'Test Premiere Theatre',
            premiere_hall: 'Sala Mare',
            premiere_date: '2025-07-15',
            closing_date: '2025-08-15',
            poster_url: 'https://example.com/poster.jpg',
            website: 'https://example.com',
            facebook: 'https://facebook.com/test',
            instagram: 'https://instagram.com/test',
            awards: 'Test Award 2025',
            program_notes: 'Note de program pentru test',
            internal_notes: 'Note interne pentru organizatori',
            team_members: 'Scenograf, Coregraf, Producător',
            duration: '120',
            language: 'română',
            genre: 'dramă',
            age_restriction: 'AG',
            country: 'România',
            institution_id: 1 // Assuming institution with ID 1 exists
        };
        
        // Create the production
        const createResponse = await axios.post('http://localhost:3001/api/productions', testProduction, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (createResponse.data.success) {
            console.log('✅ Production created successfully!');
            console.log('📋 Created production:', createResponse.data.data);
            
            const productionId = createResponse.data.data.id;
            
            // Verify the data was saved by fetching it back
            const fetchResponse = await axios.get(`http://localhost:3001/api/productions/${productionId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (fetchResponse.data.success) {
                console.log('✅ Production data verified in database!');
                console.log('🔍 Saved data:');
                const savedData = fetchResponse.data.data;
                console.log(`   Title: ${savedData.title}`);
                console.log(`   Description: ${savedData.description || 'NULL'}`);
                console.log(`   Director: ${savedData.director || 'NULL'}`);
                console.log(`   Venue: ${savedData.venue || 'NULL'}`);
                console.log(`   Cast: ${savedData.production_cast || 'NULL'}`);
                console.log(`   Last Edit: ${savedData.last_edit_date || 'NULL'}`);
            } else {
                console.log('❌ Failed to fetch created production');
            }
        } else {
            console.log('❌ Production creation failed:', createResponse.data);
        }
        
    } catch (error) {
        console.error('❌ Test failed:', error.response?.data || error.message);
    }
}

testProductionCreation();
