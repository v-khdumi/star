// Test pentru a verifica răspunsul de la backend pentru căutarea Nottara
const axios = require('axios');

// Funcție pentru a obține un token de test (dacă există un user de test)
async function testNottaraSearch() {
    try {
        // Prima încercăm să obținem un token de test
        console.log('Încercăm să obținem un token de test...');
        
        // Încearcă să faci login cu un user de test (modifică credențialele după nevoie)
        const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
            email: 'test@example.com', // Modifică cu o adresă validă de test
            password: 'password123'     // Modifică cu o parolă validă de test
        });
        
        console.log('Token obținut:', loginResponse.data.token);
        
        // Folosește tokenul pentru a căuta Nottara
        const searchResponse = await axios.post(
            'http://localhost:5000/api/ai/search-institution',
            { name: 'Nottara' },
            {
                headers: {
                    'Authorization': `Bearer ${loginResponse.data.token}`,
                    'Content-Type': 'application/json'
                }
            }
        );
        
        console.log('=== RĂSPUNS PENTRU NOTTARA ===');
        console.log(JSON.stringify(searchResponse.data, null, 2));
        
    } catch (error) {
        console.error('Eroare la testarea căutării:', error.message);
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Data:', error.response.data);
        }
    }
}

testNottaraSearch();
