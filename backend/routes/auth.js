const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', async (req, res) => {
  try {
    console.log('Registration request received:', req.body);
    const { username, email, password, firstName, lastName } = req.body;

    console.log('Checking for existing user...');
    // Check if user already exists
    const existingUser = await User.findByUsernameOrEmail(username, email);
    if (existingUser) {
      console.log('User already exists:', existingUser.username);
      return res.status(400).json({ message: 'User already exists' });
    }

    console.log('Creating new user...');
    // Create new user
    const user = await User.create({
      username,
      email,
      password, // Password will be hashed in the model
      firstName,
      lastName,
      role: 'user' // Default role is 'user'
    });
    
    console.log('User created successfully:', user.id);
    
    // Generate JWT token
    const token = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    console.log('JWT token generated');

    // Return user info without password - convert to camelCase
    const userResponse = {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role,
      institutionId: user.institution_id,
      isActive: user.is_active,
      createdAt: user.created_at,
      updatedAt: user.updated_at,
      lastLogin: user.last_login
    };

    console.log('Sending response...');
    res.status(201).json({
      token,
      user: userResponse
    });
  } catch (error) {
    console.error('Registration error details:', error);
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const { email, password, username } = req.body;
    console.log('LOGIN ATTEMPT:', { email, password, username });
    
    let user;

    // Allow login with either email or username
    if (email) {
      // Find user by email
      user = await User.findByEmail(email);
    } else if (username) {
      // Find user by username
      user = await User.findByUsername(username);
    } else {
      return res.status(400).json({ message: 'Email or username required' });
    }

    // Check if user exists
    console.log('USER FOUND:', user);
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check if user is active
    if (!user.is_active) {
      return res.status(401).json({ message: 'Account has been deactivated' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    console.log('PASSWORD MATCH:', isMatch);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Update last login time
    await User.updateLastLogin(user.id);

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    // Return user info without password
    const { password: _, ...userResponse } = user;

    // Convert snake_case to camelCase for frontend consistency
    const responseUser = {
      id: userResponse.id,
      username: userResponse.username,
      email: userResponse.email,
      firstName: userResponse.first_name,
      lastName: userResponse.last_name,
      role: userResponse.role,
      institutionId: userResponse.institution_id,
      isActive: userResponse.is_active,
      createdAt: userResponse.created_at,
      updatedAt: userResponse.updated_at,
      lastLogin: userResponse.last_login
    };

    res.json({
      token,
      ...responseUser
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user profile
// @access  Private
router.get('/me', protect, async (req, res) => {
  try {
    // The user is already attached to the request from the protect middleware
    // The user data already in camelCase format after being processed in the middleware
    res.json(req.user);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PUT /api/auth/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', protect, async (req, res) => {
  try {
    const { firstName, lastName, email } = req.body;
    
    // Build update object
    const updateData = {};
    if (firstName !== undefined) updateData.first_name = firstName;
    if (lastName !== undefined) updateData.last_name = lastName;
    if (email !== undefined) {
      // Check if email is already in use by another user
      const existingUser = await User.findByEmail(email);
      if (existingUser && existingUser.id !== req.user.id) {
        return res.status(400).json({ message: 'Email already in use' });
      }
      updateData.email = email;
    }
    
    // Set updated timestamp
    updateData.updated_at = new Date();
    
    // Update user
    const user = await User.update(req.user.id, updateData);
    
    // Convert snake_case to camelCase for frontend consistency
    const responseUser = {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role,
      institutionId: user.institution_id,
      isActive: user.is_active,
      createdAt: user.created_at,
      updatedAt: user.updated_at,
      lastLogin: user.last_login
    };
    
    res.json(responseUser);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PUT /api/auth/password
// @desc    Change user password
// @access  Private
router.put('/password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    // Find user
    const user = await User.findById(req.user.id);
    
    // Check current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    
    // Hash the new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    
    // Update password
    await User.update(req.user.id, {
      password: hashedPassword,
      updated_at: new Date()
    });
    
    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/auth/users
// @desc    Get all users (admin only)
// @access  Private/Admin
router.get('/users', protect, adminOnly, async (req, res) => {
  try {
    const users = await User.findAll();
    
    // Convert snake_case to camelCase for frontend consistency
    const responseUsers = users.map(user => ({
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role,
      institutionId: user.institution_id,
      isActive: user.is_active,
      createdAt: user.created_at,
      updatedAt: user.updated_at,
      lastLogin: user.last_login
    }));
    
    res.json(responseUsers);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/auth/users
// @desc    Create a new user (admin only)
// @access  Private/Admin
router.post('/users', protect, adminOnly, async (req, res) => {
  try {
    const { username, email, password, firstName, lastName, role, institutionId } = req.body;

    // Validate role
    if (role && !['user', 'moderator', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role specified' });
    }

    // Moderators must have an institution assigned
    if (role === 'moderator' && !institutionId) {
      return res.status(400).json({ message: 'Moderators must be assigned to an institution' });
    }

    // Check if user already exists
    const existingUser = await User.findByUsernameOrEmail(username, email);
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Create new user using the role validation method
    const userData = {
      username,
      email,
      password,
      first_name: firstName,
      last_name: lastName,
      role: role || 'user',
      institution_id: institutionId || null,
      is_active: true,
      created_by: req.user.id
    };
    
    const user = await User.createWithRole(userData);

    // Convert snake_case to camelCase for frontend consistency
    const responseUser = {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role,
      institutionId: user.institution_id,
      isActive: user.is_active,
      createdAt: user.created_at,
      updatedAt: user.updated_at
    };

    res.status(201).json(responseUser);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PUT /api/auth/users/:id
// @desc    Update a user (admin only)
// @access  Private/Admin
router.put('/users/:id', protect, adminOnly, async (req, res) => {
  try {
    const { username, email, firstName, lastName, role, institutionId, isActive } = req.body;
    
    // Check if user exists
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Validate role if being updated
    if (role && !['user', 'moderator', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role specified' });
    }

    // Check moderator institution assignment
    const newRole = role !== undefined ? role : user.role;
    const newInstitutionId = institutionId !== undefined ? institutionId : user.institution_id;
    
    if (newRole === 'moderator' && !newInstitutionId) {
      return res.status(400).json({ message: 'Moderators must be assigned to an institution' });
    }
    
    // Build update object
    const updateData = {};
    if (username !== undefined) updateData.username = username;
    if (email !== undefined) {
      // Check if email is already in use by another user
      const existingUser = await User.findByEmail(email);
      if (existingUser && existingUser.id !== req.params.id) {
        return res.status(400).json({ message: 'Email already in use' });
      }
      updateData.email = email;
    }
    if (firstName !== undefined) updateData.first_name = firstName;
    if (lastName !== undefined) updateData.last_name = lastName;
    if (role !== undefined) updateData.role = role;
    if (institutionId !== undefined) updateData.institution_id = institutionId;
    if (isActive !== undefined) updateData.is_active = isActive;
    
    // Set updated timestamp and user
    updateData.updated_at = new Date();
    updateData.updated_by = req.user.id;
    
    // Update user
    const updatedUser = await User.update(req.params.id, updateData);
    
    // Convert snake_case to camelCase for frontend consistency
    const responseUser = {
      id: updatedUser.id,
      username: updatedUser.username,
      email: updatedUser.email,
      firstName: updatedUser.first_name,
      lastName: updatedUser.last_name,
      role: updatedUser.role,
      institutionId: updatedUser.institution_id,
      isActive: updatedUser.is_active,
      createdAt: updatedUser.created_at,
      updatedAt: updatedUser.updated_at,
      lastLogin: updatedUser.last_login
    };
    
    res.json(responseUser);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   DELETE /api/auth/users/:id
// @desc    Delete a user (admin only)
// @access  Private/Admin
router.delete('/users/:id', protect, adminOnly, async (req, res) => {
  try {
    // Check if user exists
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    // Prevent deleting the default admin
    if (user.username === 'admin') {
      return res.status(403).json({ message: 'Cannot delete the default admin user.' });
    }
    // Delete user
    await User.delete(req.params.id);
    res.json({ message: 'User removed' });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/auth/moderators
// @desc    Get all moderators with their institution assignments
// @access  Private/Admin
router.get('/moderators', protect, adminOnly, async (req, res) => {
  try {
    const moderators = await User.getAllModerators();
    
    // Convert snake_case to camelCase for frontend consistency
    const responseModerators = moderators.map(moderator => ({
      id: moderator.id,
      username: moderator.username,
      email: moderator.email,
      firstName: moderator.first_name,
      lastName: moderator.last_name,
      role: moderator.role,
      institutionId: moderator.institution_id,
      institutionName: moderator.institution_name,
      isActive: moderator.is_active,
      createdAt: moderator.created_at,
      updatedAt: moderator.updated_at,
      lastLogin: moderator.last_login
    }));
    
    res.json(responseModerators);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/auth/moderators/institution/:institutionId
// @desc    Get moderators for a specific institution
// @access  Private/Admin
router.get('/moderators/institution/:institutionId', protect, adminOnly, async (req, res) => {
  try {
    const moderators = await User.getModeratorsByInstitution(req.params.institutionId);
    
    // Convert snake_case to camelCase for frontend consistency
    const responseModerators = moderators.map(moderator => ({
      id: moderator.id,
      username: moderator.username,
      email: moderator.email,
      firstName: moderator.first_name,
      lastName: moderator.last_name,
      role: moderator.role,
      institutionId: moderator.institution_id,
      isActive: moderator.is_active,
      createdAt: moderator.created_at,
      updatedAt: moderator.updated_at,
      lastLogin: moderator.last_login
    }));
    
    res.json(responseModerators);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PUT /api/auth/moderators/:id/institution
// @desc    Assign or update moderator's institution
// @access  Private/Admin
router.put('/moderators/:id/institution', protect, adminOnly, async (req, res) => {
  try {
    const { institutionId } = req.body;
    
    if (!institutionId) {
      return res.status(400).json({ message: 'Institution ID is required' });
    }
    
    // Check if user exists and is a moderator
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (user.role !== 'moderator') {
      return res.status(400).json({ message: 'User must be a moderator' });
    }
    
    // Assign moderator to institution
    const updatedUser = await User.assignModeratorToInstitution(req.params.id, institutionId, req.user.id);
    
    // Convert snake_case to camelCase for frontend consistency
    const responseUser = {
      id: updatedUser.id,
      username: updatedUser.username,
      email: updatedUser.email,
      firstName: updatedUser.first_name,
      lastName: updatedUser.last_name,
      role: updatedUser.role,
      institutionId: updatedUser.institution_id,
      isActive: updatedUser.is_active,
      createdAt: updatedUser.created_at,
      updatedAt: updatedUser.updated_at,
      lastLogin: updatedUser.last_login
    };
    
    res.json(responseUser);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;