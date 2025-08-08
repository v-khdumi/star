const { spawn } = require('child_process');

// Set environment variables for Azure deployment
process.env.PORT = process.env.PORT || '8080';
process.env.NODE_ENV = 'production';

console.log('🚀 Starting Azure server...');
console.log(`📍 PORT: ${process.env.PORT}`);
console.log(`🌍 NODE_ENV: ${process.env.NODE_ENV}`);

// Start the server
const serverProcess = spawn('node', ['server/index.js'], {
  stdio: 'inherit',
  env: process.env
});

serverProcess.on('error', (error) => {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
});

serverProcess.on('exit', (code) => {
  console.log(`Server process exited with code ${code}`);
  process.exit(code);
});
