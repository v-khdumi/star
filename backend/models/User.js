const bcrypt = require('bcryptjs');
const db = require('../database/db');

class User {  
  // Get user by ID
  static async findById(id) {
    const user = await db.findById('__user', id);
    if (user) {
      // Map database fields to application fields
      user.is_active = user.enabled;
    }
    return user;
  }
  // Find user by email
  static async findByEmail(email) {
    const result = await db.query('SELECT * FROM __user WHERE email = $1', [email]);
    const user = result.rows[0];
    if (user) {
      // Map database fields to application fields
      user.is_active = user.enabled;
    }
    return user;
  }
  
  // Find user by username
  static async findByUsername(username) {
    const result = await db.query('SELECT * FROM __user WHERE username = $1', [username]);
    const user = result.rows[0];
    if (user) {
      // Map database fields to application fields
      user.is_active = user.enabled;
    }
    return user;
  }
  // Find user by username or email
  static async findByUsernameOrEmail(username, email) {
    const result = await db.query(
      'SELECT * FROM __user WHERE username = $1 OR email = $2', 
      [username, email]
    );
    const user = result.rows[0];
    if (user) {
      // Map database fields to application fields
      user.is_active = user.enabled;
    }
    return user;
  }

  // Create a new user
  static async create(userData) {
    // Hash the password
    const salt = await bcrypt.genSalt(10);
    userData.password = await bcrypt.hash(userData.password, salt);
    
    // Set created_at and updated_at timestamps
    userData.created_at = new Date();
    userData.updated_at = new Date();
      // Convert camelCase to snake_case for PostgreSQL
    const dbUser = {
      username: userData.username,
      email: userData.email,
      password: userData.password,
      role: userData.role || 'user',
      institution_id: userData.institutionId,
      first_name: userData.firstName,
      last_name: userData.lastName,
      enabled: userData.isActive !== false, // Map is_active to enabled
      created_at: userData.created_at,
      updated_at: userData.updated_at
    };

    return db.create('__user', dbUser);
  }

  // Compare password with stored hash
  static async comparePassword(password, hashedPassword) {
    return await bcrypt.compare(password, hashedPassword);
  }

  // Update user
  static async update(id, userData) {
    // Update timestamp
    userData.updated_at = new Date();
    
    // Convert camelCase to snake_case for PostgreSQL
    const dbUser = {};
    if (userData.username) dbUser.username = userData.username;
    if (userData.email) dbUser.email = userData.email;
    if (userData.role) dbUser.role = userData.role;
    if (userData.institutionId !== undefined) dbUser.institution_id = userData.institutionId;
    if (userData.firstName) dbUser.first_name = userData.firstName;
    if (userData.lastName) dbUser.last_name = userData.lastName;    if (userData.isActive !== undefined) dbUser.is_active = userData.isActive;
    dbUser.updated_at = userData.updated_at;
    
    return db.update('__user', id, dbUser);
  }

  // Update password
  static async updatePassword(id, password) {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    return db.update('__user', id, { 
      password: hashedPassword,
      updated_at: new Date()
    });
  }
  // Update last login timestamp
  static async updateLastLogin(id) {
    return db.update('__user', id, { 
      last_login: new Date(),
      updated_at: new Date()
    });
  }
  
  // Helper methods for role management
  
  // Check if user can manage other users (only admin)
  static async canManageUsers(userId) {
    const user = await this.findById(userId);
    return user && user.role === 'admin';
  }
  
  // Check if user can approve new user requests (only admin)
  static async canApproveUsers(userId) {
    const user = await this.findById(userId);
    return user && user.role === 'admin';
  }
  
  // Check if user has access to specific institution data
  static async hasInstitutionAccess(userId, institutionId) {
    const user = await this.findById(userId);
    if (!user) return false;
    
    // Admin can access all institutions
    if (user.role === 'admin') return true;
    
    // Moderator can only access their assigned institution
    if (user.role === 'moderator') {
      return user.institution_id && user.institution_id.toString() === institutionId.toString();
    }
    
    return false;
  }
  
  // Get moderators by institution
  static async getModeratorsByInstitution(institutionId) {
    const query = `
      SELECT u.*, i.name as institution_name 
      FROM __user u 
      LEFT JOIN __institution i ON u.institution_id = i.id 
      WHERE u.role = 'moderator' AND u.institution_id = $1 AND u.is_active = true
      ORDER BY u.first_name, u.last_name
    `;
    const result = await db.query(query, [institutionId]);
    return result.rows;
  }
  
  // Get all moderators with their institutions
  static async getAllModerators() {
    const query = `
      SELECT u.*, i.name as institution_name 
      FROM __user u 
      LEFT JOIN __institution i ON u.institution_id = i.id 
      WHERE u.role = 'moderator' AND u.is_active = true
      ORDER BY i.name, u.first_name, u.last_name
    `;
    const result = await db.query(query);
    return result.rows;
  }
  
  // Assign moderator to institution (only admin can do this)
  static async assignModeratorToInstitution(moderatorId, institutionId, adminId) {
    // Verify admin permission
    const canManage = await this.canManageUsers(adminId);
    if (!canManage) {
      throw new Error('Only administrators can assign moderators to institutions');
    }
    
    // Verify moderator exists and is a moderator
    const moderator = await this.findById(moderatorId);
    if (!moderator || moderator.role !== 'moderator') {
      throw new Error('User is not a moderator');
    }
    
    // Verify institution exists
    const Institution = require('./Institution');
    const institution = await Institution.findById(institutionId);
    if (!institution) {
      throw new Error('Institution not found');
    }
    
    return this.update(moderatorId, { 
      institutionId: institutionId 
    });
  }
  
  // Create user with role validation
  static async createWithRole(userData, creatorId) {
    // Verify creator permissions
    const creator = await this.findById(creatorId);
    if (!creator || creator.role !== 'admin') {
      throw new Error('Only administrators can create new users');
    }
    
    // If creating a moderator, ensure institution is provided
    if (userData.role === 'moderator' && !userData.institutionId) {
      throw new Error('Moderators must be assigned to an institution');
    }
    
    // If creating an admin, don't require institution
    if (userData.role === 'admin') {
      userData.institutionId = null;
    }
    
    return this.create(userData);
  }
  
  // Delete user
  static async delete(id) {
    return db.delete('__user', id);
  }
}

module.exports = User;