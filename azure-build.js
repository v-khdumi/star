#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🚀 Starting optimized Azure build process...');

// Check if build folder exists
const buildPath = path.join(process.cwd(), 'build');
if (!fs.existsSync(buildPath)) {
  console.log('📦 Build folder not found, running optimized React build...');
  
  // Run React build with memory optimization
  const { execSync } = require('child_process');
  try {    // Set environment variables for minimal memory usage
    const buildEnv = {
      ...process.env,
      CI: 'false',
      GENERATE_SOURCEMAP: 'false',
      NODE_OPTIONS: '--max-old-space-size=512',
      ESLINT_NO_DEV_ERRORS: 'true',
      DISABLE_ESLINT_PLUGIN: 'true',
      SKIP_PREFLIGHT_CHECK: 'true'
    };
    
    console.log('🔧 Building with optimized memory settings...');
    execSync('cross-env CI=false GENERATE_SOURCEMAP=false NODE_OPTIONS="--max-old-space-size=512" react-scripts build', { 
      stdio: 'inherit',
      env: buildEnv
    });
  } catch (error) {
    console.error('❌ React build failed:', error);
    process.exit(1);
  }
}

// Copy build to server public folder
const serverPublicPath = path.join(process.cwd(), 'server', 'public');
console.log(`📂 Copying build to ${serverPublicPath}...`);

// Remove existing public folder
if (fs.existsSync(serverPublicPath)) {
  fs.rmSync(serverPublicPath, { recursive: true, force: true });
}

// Copy build to public
const copyDir = (src, dest) => {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  
  const entries = fs.readdirSync(src, { withFileTypes: true });
  
  for (let entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
};

try {
  copyDir(buildPath, serverPublicPath);
  console.log('✅ Build files copied successfully!');
} catch (error) {
  console.error('❌ Failed to copy build files:', error);
  process.exit(1);
}

console.log('🎉 Azure build process completed successfully!');
