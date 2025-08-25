// Simple password reset test for Editor1@admin.com
const pool = require('./config/database');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

async function testPasswordReset() {
  console.log('🔧 Testing password reset...');
  
  try {
    // Check current user
    const user = await pool.query('SELECT * FROM __users WHERE email = $1', ['Editor1@admin.com']);
    if (user.rows.length === 0) {
      console.log('❌ User not found');
      return;
    }
    
    console.log('👤 Found user:', user.rows[0].email);
    
    // Test current password
    const isValid = await bcrypt.compare('editor123', user.rows[0].password);
    console.log('🔐 Current password valid:', isValid);
    
    // Generate new temp password
    const newPassword = crypto.randomBytes(8).toString('hex');
    console.log('🔑 New temp password:', newPassword);
    
    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    
    // Update password
    await pool.query('UPDATE __users SET password = $1 WHERE email = $2', 
      [hashedPassword, 'Editor1@admin.com']);
    
    console.log('✅ Password updated successfully');
    
    // Test new password
    const newUser = await pool.query('SELECT password FROM __users WHERE email = $1', ['Editor1@admin.com']);
    const newIsValid = await bcrypt.compare(newPassword, newUser.rows[0].password);
    console.log('🔐 New password valid:', newIsValid);
    
    console.log('\n📋 Summary:');
    console.log('Email: Editor1@admin.com');
    console.log('New password:', newPassword);
    console.log('✅ Password reset completed');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
  
  process.exit(0);
}

testPasswordReset();
