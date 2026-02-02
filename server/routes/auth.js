const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const config = require('../config');
const { authenticateToken } = require('../middleware/auth');
const { authLimiter } = require('../middleware/security'); // Rate limiting pentru auth

const router = express.Router();

// Login endpoint - cu rate limiting strict
router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('🔐 Login attempt:', { email, hasPassword: !!password });    // Find user in database (case-insensitive email lookup)
    const userQuery = 'SELECT * FROM __users WHERE LOWER(email) = LOWER($1)';
    const userResult = await pool.query(userQuery, [email]);

    if (userResult.rows.length === 0) {
      console.log('❌ User not found:', email);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = userResult.rows[0];
    console.log('👤 User found:', { id: user.id, email: user.email, status: user.status });

    // Check if user is active
    if (user.status !== 'active') {
      console.log('⏳ User account pending approval:', email);
      return res.status(401).json({ error: 'Account pending approval or inactive' });
    }    // Check password - support both regular password and temporary password
    let validPassword = false;
    let isTemporaryPassword = false;
    
    // First try regular password
    validPassword = await bcrypt.compare(password, user.password);
    console.log('🔑 Regular password check:', { valid: validPassword });
    
    // If regular password fails, check temporary password (if exists and not expired)
    if (!validPassword && user.temp_password && user.temp_password_expires_at) {
      const now = new Date();
      const expiresAt = new Date(user.temp_password_expires_at);
      
      if (now <= expiresAt) {
        validPassword = await bcrypt.compare(password, user.temp_password);
        isTemporaryPassword = validPassword;
        console.log('🔑 Temporary password check:', { valid: validPassword, expired: false });
      } else {
        console.log('🔑 Temporary password expired at:', expiresAt.toISOString());
      }
    }
    
    if (!validPassword) {
      console.log('❌ Invalid password for user:', email);
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    if (isTemporaryPassword) {
      console.log('✅ Login with temporary password - user will need to change password');
    }// Get user role
    const roleQuery = 'SELECT name FROM __roles WHERE id = $1';
    const roleResult = await pool.query(roleQuery, [user.role]);
    const roleName = roleResult.rows[0]?.name || 'User';
    console.log('👔 User role:', roleName);

    // Update last access
    await pool.query('UPDATE __users SET last_access = NOW() WHERE id = $1', [user.id]);

    // Generate JWT token
    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        role: roleName,
        institution_id: user.institution_id 
      },
      config.JWT_SECRET,
      { expiresIn: '24h' }
    );    console.log('✅ Login successful for:', email);
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: roleName,
        status: user.status,
        institution_id: user.institution_id
      },
      passwordChangeRequired: isTemporaryPassword
    });
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Token verification endpoint
router.get('/me', authenticateToken, async (req, res) => {
  try {    console.log('🔍 /auth/me endpoint called for user:', req.user.id);
    
    // Get fresh user data from database
    const userQuery = 'SELECT * FROM __users WHERE id = $1';
    const userResult = await pool.query(userQuery, [req.user.id]);

    console.log('👤 User query result:', userResult.rows.length, 'rows');

    if (userResult.rows.length === 0) {
      console.log('❌ User not found in database');
      return res.status(404).json({ error: 'User not found' });
    }

    const user = userResult.rows[0];
    console.log('👤 User found:', { id: user.id, email: user.email, status: user.status });
    
    // Check if user is still active
    if (user.status !== 'active') {
      console.log('⏳ User account not active:', user.status);
      return res.status(401).json({ error: 'User account is not active' });
    }    // Get user role
    const roleQuery = 'SELECT name FROM __roles WHERE id = $1';
    const roleResult = await pool.query(roleQuery, [user.role]);
    const roleName = roleResult.rows[0]?.name || 'User';
      console.log('👔 User role:', roleName);// Get institution name if user has institution_id
    let institutionName = null;
    if (user.institution_id) {
      try {
        console.log('🏛️ Looking for institution with ID:', user.institution_id, '(type:', typeof user.institution_id, ')');
          // Try direct query first
        const instQuery = 'SELECT name FROM __institution WHERE id = $1';
        let instResult = await pool.query(instQuery, [user.institution_id]);
        
        if (instResult.rows.length > 0) {
          institutionName = instResult.rows[0].name;
          console.log('✅ Institution found:', institutionName);
        } else {
          console.log('❌ Institution not found with direct query. Trying with explicit casting...');
          
          // Try with explicit casting - both ways
          try {
            // If institution_id is a string number, try converting to integer
            const instResultInt = await pool.query('SELECT name FROM __institution WHERE id = $1::integer', [user.institution_id]);
            if (instResultInt.rows.length > 0) {
              institutionName = instResultInt.rows[0].name;
              console.log('✅ Institution found with integer cast:', institutionName);
            } else {
              // Try the other way - if institution table has string IDs but we have integer
              const instResultStr = await pool.query('SELECT name FROM __institution WHERE id::text = $1::text', [user.institution_id]);
              if (instResultStr.rows.length > 0) {
                institutionName = instResultStr.rows[0].name;
                console.log('✅ Institution found with string cast:', institutionName);
              }
            }
          } catch (castError) {
            console.log('❌ Casting failed:', castError.message);
          }
          
          if (!institutionName) {
            // List available institutions for debugging
            const allInstResult = await pool.query('SELECT id, name FROM __institution LIMIT 5');
            console.log('🔍 Available institutions:', allInstResult.rows);
            console.log('🔍 Looking for institution_id:', user.institution_id, 'Type:', typeof user.institution_id);
          }
        }
      } catch (instError) {
        console.error('❌ Error fetching institution name:', instError);
      }
    } else {
      console.log('ℹ️ User has no institution_id');
    }    const responseData = {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: roleName,
        status: user.status,
        institution_id: user.institution_id,
        institution_name: institutionName
      },
      debug: {
        institution_lookup_attempted: !!user.institution_id,
        institution_found: !!institutionName,
        original_institution_id: user.institution_id,
        institution_id_type: typeof user.institution_id
      }
    };

    console.log('✅ Sending response:', JSON.stringify(responseData, null, 2));
    res.json(responseData);
  } catch (error) {
    console.error('❌ Token verification error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Validate registration token
router.get('/validate-token/:token', async (req, res) => {
  try {
    const { token } = req.params;

    console.log('🔍 [validate-token] Validating token:', token);    const query = `
      SELECT rl.*, i.name as institution_name
      FROM registration_links rl
      LEFT JOIN __institution i ON rl.institution_id = i.id
      WHERE rl.token = $1 
        AND rl.is_active = true
        AND (rl.expires_at IS NULL OR rl.expires_at > NOW())
        AND (rl.max_uses IS NULL OR rl.current_uses < rl.max_uses)
    `;

    const result = await pool.query(query, [token]);

    console.log('🔍 [validate-token] Query result:', {
      rowCount: result.rows.length,
      rows: result.rows
    });    if (result.rows.length === 0) {
      // Check if token exists at all to provide better error messages
      const checkQuery = `SELECT * FROM registration_links WHERE token = $1`;
      const checkResult = await pool.query(checkQuery, [token]);
      
      console.log('🔍 [validate-token] Token exists check:', {
        exists: checkResult.rows.length > 0,
        tokenData: checkResult.rows[0]
      });

      if (checkResult.rows.length > 0) {
        const tokenData = checkResult.rows[0];
        
        // Provide specific error message
        if (!tokenData.is_active) {
          return res.status(404).json({ 
            success: false, 
            error: 'Acest link de înregistrare a fost dezactivat.' 
          });
        }
        
        if (tokenData.expires_at && new Date(tokenData.expires_at) < new Date()) {
          return res.status(404).json({ 
            success: false, 
            error: 'Acest link de înregistrare a expirat.' 
          });
        }
        
        if (tokenData.max_uses && tokenData.current_uses >= tokenData.max_uses) {
          return res.status(404).json({ 
            success: false, 
            error: 'Acest link de înregistrare a fost deja folosit și nu mai poate fi utilizat.' 
          });
        }
      }

      return res.status(404).json({ 
        success: false, 
        error: 'Link de înregistrare invalid.' 
      });
    }

    const link = result.rows[0];

    res.json({
      success: true,
      data: {
        token: link.token,
        role: link.role || 'editor',
        description: link.description,
        institution_id: link.institution_id,
        institution: link.institution_name ? {
          id: link.institution_id,
          name: link.institution_name
        } : null,
        expires_at: link.expires_at,
        remaining_uses: link.max_uses ? (link.max_uses - link.current_uses) : null
      }
    });  } catch (error) {
    console.error('❌ [validate-token] Error:', error);
    console.error('❌ [validate-token] Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail
    });
    res.status(500).json({ success: false, error: 'Failed to validate token', details: error.message });
  }
});

// editor self-registration
router.post('/register-editor', authLimiter, async (req, res) => {
  try {
    const { 
      email, 
      password, 
      first_name, 
      last_name, 
      institution_id, 
      registration_token 
    } = req.body;

    console.log('📝 editor registration attempt:', { 
      email, 
      first_name, 
      last_name, 
      institution_id, 
      hasToken: !!registration_token 
    });    // Validate required fields
    if (!email || !password || !first_name) {
      return res.status(400).json({ 
        success: false, 
        error: 'Email, password, and name are required' 
      });
    }    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT id FROM __users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({ 
        success: false, 
        error: 'A user with this email already exists' 
      });
    }

    let finalInstitutionId = institution_id;
    let autoApprove = false;

    // If registration token is provided, validate and use it
    if (registration_token) {
      const tokenQuery = `
        SELECT rl.*, i.name as institution_name
        FROM registration_links rl
        LEFT JOIN __institution i ON rl.institution_id = i.id
        WHERE rl.token = $1 
          AND rl.is_active = true
          AND (rl.expires_at IS NULL OR rl.expires_at > NOW())
          AND (rl.max_uses IS NULL OR rl.current_uses < rl.max_uses)
      `;

      const tokenResult = await pool.query(tokenQuery, [registration_token]);

      if (tokenResult.rows.length === 0) {
        return res.status(400).json({ 
          success: false, 
          error: 'Invalid, expired, or exhausted registration token' 
        });
      }      const link = tokenResult.rows[0];
      
      // SECURITY: If token specifies an institution, user cannot override it
      if (link.institution_id && institution_id && institution_id !== link.institution_id) {
        console.warn('⚠️ User attempted to register with different institution than token specifies:', {
          token_institution: link.institution_id,
          user_provided_institution: institution_id,
          email
        });
        return res.status(400).json({ 
          success: false, 
          error: 'You cannot select a different institution than the one specified in your registration link.' 
        });
      }
      
      finalInstitutionId = link.institution_id;
      autoApprove = true; // Auto-approve users from valid tokens

      // Increment token usage
      await pool.query(
        'UPDATE registration_links SET current_uses = current_uses + 1 WHERE id = $1',
        [link.id]
      );      console.log('✅ Valid registration token used:', {
        token: registration_token,
        institution: link.institution_name,
        institution_id: link.institution_id,
        autoApprove
      });
    }

    // Validate institution - only required if no token or token doesn't specify one
    if (!finalInstitutionId && !registration_token) {
      return res.status(400).json({ 
        success: false, 
        error: 'Institution is required for editor registration' 
      });
    }
    
    // If we still don't have an institution (token without institution), reject
    if (!finalInstitutionId) {
      return res.status(400).json({ 
        success: false, 
        error: 'Institution is required. Please contact the administrator.' 
      });
    }// Get editor role ID (UUID)
    const roleResult = await pool.query(
      `SELECT id, name FROM __roles WHERE name = $1`,
      ['editor']
    );

    if (roleResult.rows.length === 0) {
      console.error('❌ editor role not found in database');
      return res.status(500).json({ 
        success: false, 
        error: 'editor role not configured' 
      });
    }

    // __users.role is UUID type, use the UUID from __roles.id directly
    const editorRoleId = roleResult.rows[0].id;
    
    console.log('🔍 Role lookup result:', {
      roleName: roleResult.rows[0].name,
      roleUuid: editorRoleId,
      roleType: typeof editorRoleId
    });    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);    // Create user
    const status = autoApprove ? 'active' : 'pending';
    
    // Treat empty last_name as NULL
    const finalLastName = last_name && last_name.trim() !== '' ? last_name : null;
    
    console.log('📝 Preparing to insert user with values:', {
      email,
      first_name,
      last_name: finalLastName,
      editorRoleId,
      editorRoleIdType: typeof editorRoleId,
      finalInstitutionId,
      status,
      hasPassword: !!hashedPassword
    });
    
    // Prepare parameters array - PostgreSQL will auto-generate ID via sequence
    const insertParams = [email, hashedPassword, first_name, finalLastName, editorRoleId, finalInstitutionId, status];
    console.log('📝 INSERT parameters array:', insertParams);
    console.log('📝 Parameter types:', insertParams.map((p, i) => `$${i+1}: ${typeof p} = ${p}`));    
    // Insert user - ID will be auto-generated by PostgreSQL sequence
    const userResult = await pool.query(`
      INSERT INTO __users 
      (email, password, first_name, last_name, role, institution_id, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, email, first_name, last_name, status
    `, insertParams);

    const newUser = userResult.rows[0];

    console.log('✅ editor created:', {
      id: newUser.id,
      email: newUser.email,
      status: newUser.status,
      autoApproved: autoApprove
    });

    res.json({
      success: true,
      data: {
        user: {
          id: newUser.id,
          email: newUser.email,
          first_name: newUser.first_name,
          last_name: newUser.last_name,
          status: newUser.status
        }
      },
      message: autoApprove 
        ? 'editor account created and approved successfully'
        : 'editor account created successfully. Awaiting administrator approval.'
    });
  } catch (error) {
    console.error('❌ Error registering editor:', error);
    console.error('❌ Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      stack: error.stack
    });
    res.status(500).json({ 
      success: false, 
      error: 'Failed to register editor account',
      details: error.message,
      code: error.code
    });
  }
});

// Register with special link (pre-approved)
router.post('/register-with-token', authLimiter, async (req, res) => {
  try {
    const { email, password, first_name, last_name, role_name, institution_id } = req.body;

    // Validate required fields
    if (!email || !password || !first_name || !last_name || !role_name) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Check if user already exists
    const existingUser = await pool.query('SELECT id FROM __users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Get role ID
    const roleQuery = await pool.query('SELECT id FROM __roles WHERE name = $1', [role_name]);
    if (roleQuery.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid role name' });
    }

    // Verify institution if provided
    if (institution_id) {
      const institutionQuery = await pool.query('SELECT id FROM __institution WHERE id = $1', [institution_id]);
      if (institutionQuery.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid institution' });
      }
    }    // Hash password
    const hashedPassword = await bcrypt.hash(password, config.BCRYPT_SALT_ROUNDS);

    // Create user with active status - PostgreSQL will auto-generate ID
    const userResult = await pool.query(
      'INSERT INTO __users (email, password, first_name, last_name, role, institution_id, status) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id',
      [email, hashedPassword, first_name, last_name, roleQuery.rows[0].id, institution_id, 'active']
    );
    
    const userId = userResult.rows[0].id;

    res.json({
      success: true,
      message: 'User created successfully',
      user_id: userId
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Debug endpoint to check user and institution data
router.get('/debug-user/:email', async (req, res) => {
  try {
    const { email } = req.params;
    console.log('🔍 Debug endpoint called for email:', email);
      // Get user data
    const userResult = await pool.query(`
      SELECT id, email, first_name, last_name, institution_id, status, role
      FROM __users 
      WHERE email = $1
    `, [email]);
    
    if (userResult.rows.length === 0) {
      return res.json({ error: 'User not found' });
    }
    
    const user = userResult.rows[0];
    console.log('👤 User data:', user);
    
    let institutionData = null;
    if (user.institution_id) {
      console.log('🏛️ Looking for institution with ID:', user.institution_id);
      
      // Try to find institution
      const instResult = await pool.query('SELECT id, name FROM __institution WHERE id = $1', [user.institution_id]);
      
      if (instResult.rows.length > 0) {
        institutionData = instResult.rows[0];
      } else {
        // List all institutions for debugging
        const allInst = await pool.query('SELECT id, name FROM __institution LIMIT 10');
        institutionData = { error: 'Institution not found', available: allInst.rows };
      }
    }
      // Get role name
    let roleName = null;
    if (user.role) {
      const roleResult = await pool.query('SELECT name FROM __roles WHERE id = $1', [user.role]);
      roleName = roleResult.rows[0]?.name;
    }
    
    res.json({
      user: {
        ...user,
        role_name: roleName
      },
      institution: institutionData
    });
    
  } catch (error) {
    console.error('Debug endpoint error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Temporary test endpoint for debugging institution issue
router.get('/test-institution-lookup', async (req, res) => {
  try {
    console.log('🧪 Test endpoint called');
      // Get editor2@test.com user
    const userResult = await pool.query(`
      SELECT id, email, first_name, last_name, institution_id, status
      FROM __users 
      WHERE email = 'editor2@test.com'
    `);
    
    if (userResult.rows.length === 0) {
      return res.json({ error: 'User not found' });
    }
    
    const user = userResult.rows[0];
    console.log('👤 User found:', user);
    
    let institutionName = null;
    let debugInfo = {
      institution_id: user.institution_id,
      institution_id_type: typeof user.institution_id,
      queries_tried: []
    };
    
    if (user.institution_id) {
      // Try direct query
      try {
        const instQuery = 'SELECT id, name FROM __institution WHERE id = $1';
        const instResult = await pool.query(instQuery, [user.institution_id]);
        debugInfo.queries_tried.push({
          query: 'Direct query',
          result: instResult.rows.length + ' rows',
          success: instResult.rows.length > 0
        });
        
        if (instResult.rows.length > 0) {
          institutionName = instResult.rows[0].name;
        } else {
          // Try with casting
          const instResultInt = await pool.query('SELECT id, name FROM __institution WHERE id = $1::integer', [user.institution_id]);
          debugInfo.queries_tried.push({
            query: 'Integer cast query',
            result: instResultInt.rows.length + ' rows',
            success: instResultInt.rows.length > 0
          });
          
          if (instResultInt.rows.length > 0) {
            institutionName = instResultInt.rows[0].name;
          }
        }
      } catch (error) {
        debugInfo.error = error.message;
      }
      
      // Get sample institutions for comparison
      const sampleInst = await pool.query('SELECT id, name FROM __institution WHERE id = 82');
      debugInfo.direct_lookup_82 = sampleInst.rows;
    }
    
    res.json({
      success: true,
      user: user,
      institution_name: institutionName,
      debug: debugInfo
    });
    
  } catch (error) {
    console.error('Test endpoint error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Change password endpoint - allows users to change their own password
router.post('/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;
    
    console.log(`🔐 Password change requested by user: ${req.user.email}`);
    
    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ 
        success: false, 
        error: 'Parola curentă și parola nouă sunt obligatorii' 
      });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({ 
        success: false, 
        error: 'Parola nouă trebuie să aibă minimum 6 caractere' 
      });
    }
    
    // Get current user data
    const userResult = await pool.query('SELECT password FROM __users WHERE id = $1', [userId]);
    
    if (userResult.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Utilizatorul nu a fost găsit' 
      });
    }
    
    const user = userResult.rows[0];
    
    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      console.log(`❌ Invalid current password for user: ${req.user.email}`);
      return res.status(401).json({ 
        success: false, 
        error: 'Parola curentă este incorectă' 
      });
    }
    
    // Hash new password
    const hashedNewPassword = await bcrypt.hash(newPassword, 12);
      // Update password in database
    const updateResult = await pool.query(`
      UPDATE __users 
      SET password = $1, 
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 
      RETURNING id, email, first_name, last_name
    `, [hashedNewPassword, userId]);
    
    if (updateResult.rows.length === 0) {
      return res.status(500).json({ 
        success: false, 
        error: 'Eroare la actualizarea parolei' 
      });
    }
    
    console.log(`✅ Password changed successfully for user: ${req.user.email}`);
    
    res.json({
      success: true,
      message: 'Parola a fost schimbată cu succes',
      data: {
        id: updateResult.rows[0].id,
        email: updateResult.rows[0].email,
        first_name: updateResult.rows[0].first_name,
        last_name: updateResult.rows[0].last_name
      }
    });
    
  } catch (error) {
    console.error('❌ Change password error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Eroare internă de server' 
    });
  }
});

module.exports = router;
