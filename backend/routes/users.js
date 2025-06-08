const express = require('express');
const router = express.Router();
const User = require('../models/User');
const UserAuthority = require('../models/UserAuthority');
const { protect, moderatorOrAdmin, adminOnly } = require('../middleware/auth');

// GET /api/users - list users (cu paginare)
router.get('/', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const name = req.query.name || '';
    const email = req.query.email || '';
    
    console.log('Request params:', { page, limit, name, email });
    
    // Build filters object
    const filters = {};
    if (name) filters.name = name;
    if (email) filters.email = email;
    
    const users = await User.findAll(filters, page, limit);
    
    // Get total count for pagination (with filter)
    const db = require('../database/db');
    let total;
    let whereClause = '';
    let values = [];
    
    if (name && email) {
      // Count with both filters
      whereClause = 'WHERE (LOWER(email) LIKE $1 OR LOWER(first_name) LIKE $1 OR LOWER(last_name) LIKE $1) AND LOWER(email) LIKE $2';
      values = [`%${name.toLowerCase()}%`, `%${email.toLowerCase()}%`];
    } else if (name) {
      // Count with name filter
      whereClause = 'WHERE LOWER(email) LIKE $1 OR LOWER(first_name) LIKE $1 OR LOWER(last_name) LIKE $1';
      values = [`%${name.toLowerCase()}%`];
    } else if (email) {
      // Count with email filter
      whereClause = 'WHERE LOWER(email) LIKE $1';
      values = [`%${email.toLowerCase()}%`];
    }
      if (whereClause) {
      const result = await db.query(`SELECT COUNT(*) FROM __user ${whereClause}`, values);
      total = parseInt(result.rows[0].count, 10);
    } else {
      total = await db.count('__user');
    }
    
    const pages = Math.ceil(total / limit);
    
    // Log users and pagination for debugging
    console.log('USERS DEBUG:', { usersCount: users.length, pagination: { total, pages, page, limit } });
    
    res.json({
      users,
      pagination: { total, pages, page, limit }
    });
  } catch (err) {
    console.error('USERS ERROR:', err);
    res.status(500).json({ message: 'Eroare la listare utilizatori.' });
  }
});

// GET /api/users/:id - get user by id
router.get('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'Utilizator inexistent.' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Eroare la detaliu utilizator.' });
  }
});

// POST /api/users - create user (admin only)
router.post('/', protect, adminOnly, async (req, res) => {
  // Validare câmpuri obligatorii
  const requiredFields = ['username', 'email', 'password', 'firstName', 'lastName'];
  const missing = requiredFields.filter(f => !req.body[f]);
  if (missing.length > 0) {
    return res.status(400).json({
      message: 'Lipsesc câmpuri obligatorii.',
      missingFields: missing
    });
  }
  
  try {
    const { role, institutionId } = req.body;
    
    // Validate role
    if (role && !['user', 'moderator', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role specified' });
    }

    // Moderators must have an institution assigned
    if (role === 'moderator' && !institutionId) {
      return res.status(400).json({ message: 'Moderators must be assigned to an institution' });
    }
    
    // Convert frontend camelCase to backend snake_case
    const userData = {
      ...req.body,
      first_name: req.body.firstName,
      last_name: req.body.lastName,
      institution_id: req.body.institutionId,
      created_by: req.user.id
    };
    
    const user = await User.createWithRole(userData);
    res.status(201).json(user);
  } catch (err) {
    res.status(400).json({ message: 'Eroare la creare utilizator.', error: err.message });
  }
});

// PUT /api/users/:id - update user (admin only)
router.put('/:id', protect, adminOnly, async (req, res) => {
  // Validare pentru update: cel puțin unul dintre câmpurile principale
  const updatableFields = ['username', 'email', 'password', 'firstName', 'lastName', 'role', 'institutionId', 'isActive'];
  const hasAny = updatableFields.some(f => req.body[f] !== undefined);
  if (!hasAny) {
    return res.status(400).json({
      message: 'Trebuie să furnizați cel puțin un câmp de actualizat.',
      updatableFields
    });
  }
  
  try {
    const { role, institutionId } = req.body;
    
    // Get current user to check role transitions
    const currentUser = await User.findById(req.params.id);
    if (!currentUser) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Validate role if being updated
    if (role && !['user', 'moderator', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role specified' });
    }

    // Check moderator institution assignment
    const newRole = role !== undefined ? role : currentUser.role;
    const newInstitutionId = institutionId !== undefined ? institutionId : currentUser.institution_id;
    
    if (newRole === 'moderator' && !newInstitutionId) {
      return res.status(400).json({ message: 'Moderators must be assigned to an institution' });
    }
    
    // Convert frontend camelCase to backend snake_case
    const updateData = { ...req.body };
    if (req.body.firstName) updateData.first_name = req.body.firstName;
    if (req.body.lastName) updateData.last_name = req.body.lastName;
    if (req.body.institutionId !== undefined) updateData.institution_id = req.body.institutionId;
    if (req.body.isActive !== undefined) updateData.is_active = req.body.isActive;
    updateData.updated_by = req.user.id;
    
    const user = await User.update(req.params.id, updateData);
    res.json(user);
  } catch (err) {
    res.status(400).json({ message: 'Eroare la actualizare utilizator.', error: err.message });
  }
});

// DELETE /api/users/:id - delete user (admin only)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    // Check if user exists
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Prevent deleting yourself
    if (user.id === req.user.id) {
      return res.status(403).json({ message: 'Cannot delete your own account' });
    }
    
    // Prevent deleting the default admin
    if (user.username === 'admin') {
      return res.status(403).json({ message: 'Cannot delete the default admin user' });
    }
    
    await User.delete(req.params.id);
    res.json({ message: 'Utilizator șters.' });
  } catch (err) {
    res.status(400).json({ message: 'Eroare la ștergere utilizator.' });
  }
});

// GET /api/users/count - număr total utilizatori
router.get('/count', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const count = await User.count();
    res.json({ count });
  } catch (err) {
    res.status(500).json({ message: 'Eroare la numărare utilizatori.' });
  }
});

// GET /api/users/recent - ultimii 5 utilizatori adăugați/modificați
router.get('/recent', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const recent = await User.getRecent();
    res.json({ recent });
  } catch (err) {
    res.status(500).json({ message: 'Eroare la activitate recentă utilizatori.' });
  }
});

// GET /api/users/:id/authorities - get user's authorities
router.get('/:id/authorities', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if user exists
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    const authorities = await UserAuthority.getUserAuthorities(id);
    res.json({ 
      success: true, 
      data: authorities,
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    console.error('Error fetching user authorities:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error',
      error: error.message 
    });
  }
});

// POST /api/users/:id/authorities - add authority to user
router.post('/:id/authorities', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { authorityId } = req.body;
    
    if (!authorityId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Authority ID is required' 
      });
    }
    
    // Check if user exists
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    // Check if relationship already exists
    const existing = await UserAuthority.findByUserAndAuthority(id, authorityId);
    if (existing) {
      return res.status(409).json({ 
        success: false, 
        message: 'User already has this authority' 
      });
    }
    
    const userAuthority = await UserAuthority.grantAuthority(id, authorityId);
    res.status(201).json({ 
      success: true, 
      data: userAuthority,
      message: 'Authority granted successfully'
    });
  } catch (error) {
    console.error('Error granting authority to user:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error',
      error: error.message 
    });
  }
});

// DELETE /api/users/:id/authorities/:authorityId - remove authority from user
router.delete('/:id/authorities/:authorityId', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { id, authorityId } = req.params;
    
    // Check if user exists
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    // Find the user-authority relationship
    const userAuthority = await UserAuthority.findByUserAndAuthority(id, authorityId);
    if (!userAuthority) {
      return res.status(404).json({ 
        success: false, 
        message: 'User does not have this authority' 
      });
    }
    
    await UserAuthority.revokeAuthority(id, authorityId);
    res.json({ 
      success: true, 
      message: 'Authority revoked successfully' 
    });
  } catch (error) {
    console.error('Error revoking authority from user:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error',
      error: error.message 
    });
  }
});

// GET /api/users/:id/authorities/:authorityId/check - check if user has specific authority
router.get('/:id/authorities/:authorityId/check', protect, async (req, res) => {
  try {
    const { id, authorityId } = req.params;
    
    // Check if user exists
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }
    
    const hasAuthority = await UserAuthority.hasAuthority(id, authorityId);
    res.json({ 
      success: true, 
      data: {
        userId: id,
        authorityId,
        hasAuthority
      }
    });
  } catch (error) {
    console.error('Error checking user authority:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error',
      error: error.message 
    });
  }
});

module.exports = router;
