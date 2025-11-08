#!/usr/bin/env node
/**
 * Azure Build Script
 * Custom build script for Azure deployment with memory optimizations
 */

const { execSync } = require('child_process');

console.log('🔨 Starting Azure-optimized build...\n');

try {
  // Set environment variables for optimized build
  process.env.NODE_ENV = 'production';
  process.env.GENERATE_SOURCEMAP = 'false';
  process.env.CI = 'false';
  process.env.INLINE_RUNTIME_CHUNK = 'false';
  
  // Run React build
  console.log('📦 Building React application...');
  execSync('react-scripts build', {
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_OPTIONS: '--max-old-space-size=512'
    }
  });
  
  console.log('\n✅ Azure build completed successfully!');
  process.exit(0);
  
} catch (error) {
  console.error('\n❌ Build failed:', error.message);
  process.exit(1);
}
