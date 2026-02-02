/**
 * Simple script to fetch and display debug info about old database tables
 * Run this after logging into the admin panel to get your auth token
 * 
 * Usage:
 *   1. Login to admin panel
 *   2. Open browser console (F12)
 *   3. Copy your token: localStorage.getItem('token')
 *   4. Run: node server/get-table-info.js YOUR_TOKEN_HERE
 */

const https = require('https');
const http = require('http');

const token = process.argv[2];

if (!token) {
  console.error('\n❌ Error: No token provided!');
  console.error('\nUsage:');
  console.error('  1. Login to admin panel at http://localhost:3002/admin/login');
  console.error('  2. Open browser console (F12)');
  console.error('  3. Run: localStorage.getItem("token")');
  console.error('  4. Copy the token and run: node server/get-table-info.js YOUR_TOKEN_HERE\n');
  process.exit(1);
}

const options = {
  hostname: 'localhost',
  port: 3002,
  path: '/api/admin/sync/debug-tables',
  method: 'GET',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
};

console.log('\n🔍 Fetching table information from old database...\n');

const req = http.request(options, (res) => {
  let data = '';

  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    try {
      const result = JSON.parse(data);
      
      if (!result.success) {
        console.error('❌ Error:', result.error);
        process.exit(1);
      }

      const { database, tunnelPort, totalTables, tableDetails, recommendations, relevantTables } = result.data;

      console.log('═'.repeat(80));
      console.log(`📊 Database: ${database}`);
      console.log(`🔐 Tunnel Port: ${tunnelPort}`);
      console.log(`📋 Total Tables: ${totalTables}`);
      console.log(`⭐ Relevant Tables: ${relevantTables.length}`);
      console.log('═'.repeat(80));

      // Show recommendations
      console.log('\n📝 RECOMMENDED SYNC CONFIGURATION:\n');
      console.log('─'.repeat(80));
      
      if (Object.keys(recommendations).length > 0) {
        console.log('\nconst tables = {');
        Object.entries(recommendations).forEach(([key, rec], idx, arr) => {
          const pluralKey = key + 's';
          console.log(`  ${pluralKey}: {`);
          console.log(`    oldTable: '${rec.oldTable}',`);
          console.log(`    newTable: '${rec.newTable}',`);
          console.log(`    idField: 'id',`);
          console.log(`    displayFields: ['${rec.columns.includes('name') ? 'name' : rec.columns.includes('title') ? 'title' : rec.columns[1] || 'id'}'],`);
          console.log(`    // ${rec.rowCount.toLocaleString()} rows, ${rec.columns.length} columns`);
          console.log(`  }${idx < arr.length - 1 ? ',' : ''}`);
        });
        console.log('};');
        
        // Show column details for each recommended table
        console.log('\n\n📋 COLUMN DETAILS:\n');
        console.log('─'.repeat(80));
        Object.entries(recommendations).forEach(([key, rec]) => {
          console.log(`\n${key.toUpperCase()} (${rec.oldTable}):`);
          console.log(`  Columns (${rec.columns.length}):`, rec.columns.slice(0, 20).join(', '));
          if (rec.columns.length > 20) {
            console.log(`  ... and ${rec.columns.length - 20} more columns`);
          }
        });
      } else {
        console.log('\n⚠️ No matching tables found for: person, institution, production, work');
      }

      // Show all relevant tables
      console.log('\n\n⭐ ALL RELEVANT TABLES:\n');
      console.log('─'.repeat(80));
      relevantTables.forEach(tableName => {
        const details = tableDetails[tableName];
        console.log(`\n${tableName}:`);
        console.log(`  Rows: ${details.rowCount.toLocaleString()}`);
        console.log(`  Columns (${details.columnCount}):`, details.columns.slice(0, 15).map(c => c.name).join(', '));
        if (details.columns.length > 15) {
          console.log(`  ... and ${details.columns.length - 15} more`);
        }
      });

      console.log('\n\n═'.repeat(80));
      console.log('✅ Debug information retrieved successfully!');
      console.log('═'.repeat(80));
      console.log('\n💡 Next steps:');
      console.log('   1. Copy the recommended configuration above');
      console.log('   2. Update server/routes/admin.js with the correct table names');
      console.log('   3. Test the sync at http://localhost:3002/admin/database-sync\n');

    } catch (error) {
      console.error('❌ Failed to parse response:', error.message);
      console.error('Response:', data);
      process.exit(1);
    }
  });
});

req.on('error', (error) => {
  console.error('\n❌ Request failed:', error.message);
  console.error('\nMake sure:');
  console.error('  1. Server is running on port 3002');
  console.error('  2. You are logged in as admin');
  console.error('  3. Your token is valid\n');
  process.exit(1);
});

req.end();
