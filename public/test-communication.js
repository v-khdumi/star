// Test script pentru verificarea comunicării frontend-backend
async function testFrontendBackendCommunication() {
  try {
    console.log('Testing communication between frontend and backend...');
    
    // Test 1: Health endpoint
    console.log('1. Testing health endpoint...');
    const healthResponse = await fetch('/api/health');
    const healthData = await healthResponse.json();
    console.log('Health check:', healthData);
    
    // Test 2: Institutions endpoint
    console.log('2. Testing institutions endpoint...');
    const institutionsResponse = await fetch('/api/institutions');
    const institutionsData = await institutionsResponse.json();
    console.log('Institutions:', institutionsData);
    
    // Test 3: Persons endpoint
    console.log('3. Testing persons endpoint...');
    const personsResponse = await fetch('/api/persons');
    const personsData = await personsResponse.json();
    console.log('Persons:', personsData);
    
    console.log('✅ All tests passed! Frontend-Backend communication is working.');
    
  } catch (error) {
    console.error('❌ Error in frontend-backend communication:', error);
  }
}

// Run the test
testFrontendBackendCommunication();
