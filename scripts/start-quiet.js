#!/usr/bin/env node

// Set environment variables to suppress webpack warnings
process.env.GENERATE_SOURCEMAP = 'false';
process.env.DISABLE_NEW_JSX_TRANSFORM = 'true';
process.env.TSC_COMPILE_ON_ERROR = 'true';
process.env.ESLINT_NO_DEV_ERRORS = 'true';

// Suppress specific webpack deprecation warnings
process.env.NODE_OPTIONS = '--no-warnings';

// Start React Scripts
require('react-scripts/scripts/start');
