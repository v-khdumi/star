#!/usr/bin/env node

const { exec } = require('child_process');
const os = require('os');

console.log('?? Starting development environment...');
console.log(`?? Platform: ${os.platform()}`);

// Detect if we're on Windows
const isWindows = os.platform() === 'win32';

// Choose the appropriate command
const command = isWindows ? 'npm run dev:win' : 'npm run dev';

console.log(`?? Running command: ${command}`);
console.log('?? This will start:');
console.log('   - Backend server on http://localhost:3001');
console.log('   - Frontend server on http://localhost:3000');
console.log('   - The frontend will proxy API calls to the backend');

// Execute the command
const child = exec(command, (error, stdout, stderr) => {
  if (error) {
    console.error(`? Error: ${error}`);
    return;
  }
  if (stderr) {
    console.error(`?? Stderr: ${stderr}`);
  }
  console.log(stdout);
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n?? Stopping development servers...');
  child.kill('SIGINT');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n?? Stopping development servers...');
  child.kill('SIGTERM');
  process.exit(0);
});