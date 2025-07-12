const aiService = require('./services/aiService');

// Test simplu și rapid
async function quickTest() {
  console.log('🧪 Quick test AI instituții...');
  
  try {
    // Test cu timeout
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Timeout')), 10000)
    );
    
    const testPromise = aiService.searchInstitutionByName('Teatrul Național București');
    
    const result = await Promise.race([testPromise, timeoutPromise]);
    
    console.log('✅ Test completat cu succes');
    console.log('📊 Rezultat:', result ? 'Date primite' : 'Null');
    
    if (result && result.data) {
      console.log('🎯 Câmpuri principale:', Object.keys(result.data).slice(0, 5));
    }
    
  } catch (error) {
    console.log('⚠️ Test error:', error.message);
  }
  
  console.log('🏁 Test finalizat');
  process.exit(0);
}

quickTest();
