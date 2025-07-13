const jwt = require('jsonwebtoken');
const config = require('../config');
const pool = require('../config/database');

// Middleware pentru autentificare
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  console.log('🔐 Auth middleware - Request:', {
    method: req.method,
    url: req.url,
    path: req.path,
    originalUrl: req.originalUrl,
    authorization: authHeader ? 'Bearer ***' : 'missing',
    hasToken: !!token
  });

  if (!token) {
    console.log('❌ Auth middleware - No token provided');
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, config.JWT_SECRET);    console.log('🔓 Auth middleware - Token decoded:', { userId: decoded.id });
    
    // Simplified query first - get user without joins
    const userResult = await pool.query(`
      SELECT * FROM directus_users 
      WHERE id = $1 AND status = 'active'
    `, [decoded.id]);

    if (userResult.rows.length === 0) {
      console.log('❌ Auth middleware - User not found or inactive');
      return res.status(403).json({ error: 'User not found or inactive' });
    }

    const user = userResult.rows[0];    // Get role name separately
    let roleName = 'User';
    if (user.role) {
      try {
        // Try different approaches based on role type
        let roleQuery;
        if (typeof user.role === 'string' && user.role.includes('-')) {
          // Looks like UUID
          roleQuery = 'SELECT name FROM directus_roles WHERE id = $1::uuid';
        } else {
          // Looks like integer ID
          roleQuery = 'SELECT name FROM directus_roles WHERE id = $1::integer';
        }
        
        const roleResult = await pool.query(roleQuery, [user.role]);
        roleName = roleResult.rows[0]?.name || 'User';
        console.log('✅ Role fetched successfully:', roleName);
      } catch (roleErr) {
        console.log('⚠️  Warning: Could not fetch role name:', roleErr.message);
        console.log('⚠️  Role value and type:', { role: user.role, type: typeof user.role });
        
        // Fallback: try without casting
        try {
          const roleResult = await pool.query('SELECT name FROM directus_roles WHERE id = $1', [user.role]);
          roleName = roleResult.rows[0]?.name || 'User';
          console.log('✅ Role fetched with fallback:', roleName);
        } catch (fallbackErr) {
          console.log('❌ Fallback role query failed too:', fallbackErr.message);
        }
      }}
    
    req.user = {
      ...user,
      role: roleName // Use the fetched role name
    };
    
    console.log('👤 Auth middleware - User authenticated:', {
      id: user.id,
      email: user.email,
      role: req.user.role,
      status: user.status
    });
    
    next();
  } catch (err) {
    console.log('❌ Auth middleware - Invalid token:', err.message);
    return res.status(403).json({ error: 'Invalid token' });
  }
};

// Middleware pentru verificarea rolului de admin
const requireAdmin = (req, res, next) => {
  console.log('👑 Admin middleware - Checking user:', {
    hasUser: !!req.user,
    userRole: req.user?.role,
    userId: req.user?.id
  });
  
  if (req.user && (req.user.role === 'Administrator' || req.user.role === 'admin')) {
    console.log('✅ Admin middleware - Access granted');
    next();
  } else {
    console.log('❌ Admin middleware - Access denied');
    res.status(403).json({ error: 'Admin access required' });
  }
};

// Middleware pentru verificarea rolului de moderator sau admin
const requireModerator = (req, res, next) => {
  if (req.user && (
    req.user.role === 'Administrator' || 
    req.user.role === 'admin' ||
    req.user.role === 'Moderator' ||
    req.user.role === 'moderator'
  )) {
    next();
  } else {
    res.status(403).json({ error: 'Moderator or admin access required' });
  }
};

// Middleware pentru verificarea statusului aprobat
const requireApproved = (req, res, next) => {
  if (req.user && req.user.status === 'active') {
    next();
  } else {
    res.status(403).json({ 
      error: 'Account pending approval', 
      message: 'Your account is awaiting administrator approval'
    });
  }
};

// Middleware pentru filtrarea conținutului bazat pe instituție
const applyInstitutionFilter = (req, res, next) => {
  // Admins can see everything
  if (req.user.role === 'Administrator' || req.user.role === 'admin') {
    req.institutionFilter = {}; // No filter
    return next();
  }

  // Moderators can only see content from their institution or content they created
  if (req.user.role === 'Moderator' || req.user.role === 'moderator') {
    req.institutionFilter = {
      institution_id: req.user.institution_id,
      created_by: req.user.id
    };
    return next();
  }

  // Other users get no access
  res.status(403).json({ error: 'Insufficient permissions' });
};

// Helper function to check if user can edit specific content
const canEditContent = (user, content) => {
  // Admins can edit everything
  if (user.role === 'Administrator' || user.role === 'admin') {
    return true;
  }

  // Moderators can edit content from their institution or content they created
  if (user.role === 'Moderator' || user.role === 'moderator') {
    return (
      content.institution_id === user.institution_id ||
      content.created_by === user.id
    );
  }

  return false;
};

module.exports = {
  authenticateToken,
  requireAdmin,
  requireModerator,
  requireApproved,
  applyInstitutionFilter,
  canEditContent
};
