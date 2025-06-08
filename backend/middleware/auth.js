const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware to protect routes - verifies JWT token
exports.protect = async (req, res, next) => {
  let token;

  // Check if auth header exists and has token
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {      // Get token from header (Bearer token)
      token = req.headers.authorization.split(' ')[1];
      
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Find user from token id
      const user = await User.findById(decoded.id);

      // Check if user still exists in database
      if (!user) {
        return res.status(401).json({ message: 'Not authorized, user not found' });
      }

      // Check if user is active
      if (!user.is_active) {
        return res.status(401).json({ message: 'Account has been deactivated' });
      }
      
      // Attach user to request object
      // Convert PostgreSQL snake_case to camelCase for consistency with existing code
      req.user = {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        institutionId: user.institution_id,
        firstName: user.first_name,
        lastName: user.last_name,
        isActive: user.is_active,
        createdAt: user.created_at,
        updatedAt: user.updated_at,
        lastLogin: user.last_login
      };

      next();
    } catch (error) {
      console.error(error);
      res.status(401).json({ message: 'Not authorized, token invalid' });
    }
  } else if (!token) {
    res.status(401).json({ message: 'Not authorized, no token provided' });
  }
};

// Middleware for admin-only access
exports.adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized, admin access required' });
  }
};

// Middleware for moderator or admin access
exports.moderatorOrAdmin = (req, res, next) => {
  if (req.user && (req.user.role === 'moderator' || req.user.role === 'admin')) {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized, moderator or admin access required' });
  }
};

// Middleware for moderator access - ensures moderator has an assigned institution
exports.moderatorWithInstitution = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authorized' });
  }
  
  if (req.user.role === 'moderator') {
    if (!req.user.institutionId) {
      return res.status(403).json({ message: 'Moderator must be assigned to an institution' });
    }
    next();
  } else if (req.user.role === 'admin') {
    next(); // Admin can access everything
  } else {
    res.status(403).json({ message: 'Not authorized, moderator or admin access required' });
  }
};

// Middleware for institution-specific access control
exports.institutionAccess = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authorized' });
  }
  
  // Admin can access all institution data
  if (req.user.role === 'admin') {
    return next();
  }
  
  // Moderator can only access their assigned institution's data
  if (req.user.role === 'moderator') {
    if (!req.user.institutionId) {
      return res.status(403).json({ message: 'Moderator must be assigned to an institution' });
    }
    
    // Check if the institution parameter matches the user's institution
    const institutionId = req.params.institutionId || req.body.institutionId || req.query.institutionId;
    
    // If there's no institution parameter, they can only work with their own institution
    if (!institutionId) {
      req.body.institutionId = req.user.institutionId; // Auto-assign their institution
      return next();
    }
    
    // Check if user belongs to the specified institution
    if (req.user.institutionId.toString() === institutionId.toString()) {
      return next();
    } else {
      return res.status(403).json({ message: 'Not authorized to access this institution\'s data' });
    }
  }
  
  return res.status(403).json({ message: 'Not authorized' });
};

// Middleware to filter data by institution for moderators
exports.filterByInstitution = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authorized' });
  }
  
  // Admin can see all data, no filtering needed
  if (req.user.role === 'admin') {
    return next();
  }
  
  // Moderator can only see data from their institution
  if (req.user.role === 'moderator') {
    if (!req.user.institutionId) {
      return res.status(403).json({ message: 'Moderator must be assigned to an institution' });
    }
    
    // Add institution filter to query parameters
    req.query.institutionId = req.user.institutionId;
    req.institutionFilter = { institution_id: req.user.institutionId };
    return next();
  }
  
  return res.status(403).json({ message: 'Not authorized' });
};

module.exports = {
  protect: exports.protect,
  adminOnly: exports.adminOnly,
  moderatorOrAdmin: exports.moderatorOrAdmin,
  moderatorWithInstitution: exports.moderatorWithInstitution,
  institutionAccess: exports.institutionAccess,
  filterByInstitution: exports.filterByInstitution
};