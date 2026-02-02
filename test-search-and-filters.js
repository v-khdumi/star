/**
 * Test pentru search și filtre după modificările profile pages
 * Verifică dacă toate câmpurile din baza de date sunt incluse în căutare
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3001/api';

async function testSearchAndFilters() {
    console.log('🔍 Testing Search and Filters Functionality...\n');

    try {
        // Test 1: Verifică dacă endpoint-urile de search funcționează
        console.log('📋 Testing search endpoints...');
        
        const endpoints = [
            '/persons/search?q=test',
            '/productions/search?q=test', 
            '/works/search?q=test',
            '/institutions/search?q=test'
        ];

        for (const endpoint of endpoints) {
            try {
                const response = await axios.get(BASE_URL + endpoint);
                console.log(`✅ ${endpoint}: Status ${response.status}`);
            } catch (error) {
                console.log(`❌ ${endpoint}: Error ${error.response?.status || error.message}`);
            }
        }

        // Test 2: Verifică filtrele pentru persons
        console.log('\n👤 Testing person filters...');
        try {
            const personFilters = await axios.get(BASE_URL + '/persons?nationality=romanian');
            console.log(`✅ Person nationality filter: ${personFilters.data.length} results`);
        } catch (error) {
            console.log(`❌ Person nationality filter: Error ${error.response?.status || error.message}`);
        }

        // Test 3: Verifică filtrele pentru productions
        console.log('\n🎭 Testing production filters...');
        try {
            const productionFilters = await axios.get(BASE_URL + '/productions?genre=dramă');
            console.log(`✅ Production genre filter: ${productionFilters.data.length} results`);
        } catch (error) {
            console.log(`❌ Production genre filter: Error ${error.response?.status || error.message}`);
        }

        // Test 4: Verifică filtrele pentru works
        console.log('\n📚 Testing work filters...');
        try {
            const workFilters = await axios.get(BASE_URL + '/works?type=piesă');
            console.log(`✅ Work type filter: ${workFilters.data.length} results`);
        } catch (error) {
            console.log(`❌ Work type filter: Error ${error.response?.status || error.message}`);
        }

        // Test 5: Verifică filtrele pentru institutions
        console.log('\n🏛️ Testing institution filters...');
        try {
            const institutionFilters = await axios.get(BASE_URL + '/institutions?type=teatru');
            console.log(`✅ Institution type filter: ${institutionFilters.data.length} results`);
        } catch (error) {
            console.log(`❌ Institution type filter: Error ${error.response?.status || error.message}`);
        }

        // Test 6: Verifică search combinat
        console.log('\n🔍 Testing combined search...');
        try {
            const combinedSearch = await axios.get(BASE_URL + '/search?q=ion&type=all');
            console.log(`✅ Combined search: ${combinedSearch.data.total || 'N/A'} total results`);
            if (combinedSearch.data.persons) console.log(`   - Persons: ${combinedSearch.data.persons.length}`);
            if (combinedSearch.data.productions) console.log(`   - Productions: ${combinedSearch.data.productions.length}`);
            if (combinedSearch.data.works) console.log(`   - Works: ${combinedSearch.data.works.length}`);
            if (combinedSearch.data.institutions) console.log(`   - Institutions: ${combinedSearch.data.institutions.length}`);
        } catch (error) {
            console.log(`❌ Combined search: Error ${error.response?.status || error.message}`);
        }

        // Test 7: Verifică endpoint-urile pentru dropdown-uri
        console.log('\n📊 Testing dropdown endpoints...');
        const dropdownEndpoints = [
            '/persons/filters',
            '/productions/filters',
            '/works/filters', 
            '/institutions/filters'
        ];

        for (const endpoint of dropdownEndpoints) {
            try {
                const response = await axios.get(BASE_URL + endpoint);
                console.log(`✅ ${endpoint}: Available filters`);
                if (response.data) {
                    Object.keys(response.data).forEach(key => {
                        const count = Array.isArray(response.data[key]) ? response.data[key].length : 'N/A';
                        console.log(`   - ${key}: ${count} options`);
                    });
                }
            } catch (error) {
                console.log(`❌ ${endpoint}: Error ${error.response?.status || error.message}`);
            }
        }

        console.log('\n✅ Search and filters test completed!');

    } catch (error) {
        console.error('❌ Test failed:', error.message);
    }
}

// Rulează testul
testSearchAndFilters();
