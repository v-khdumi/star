const pool = require('../database/pool');

class UserAuthority {
  constructor(data = {}) {
    this.id = data.id;
    this.user_id = data.user_id;
    this.authority_id = data.authority_id;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  static async create(userData) {
    const { user_id, authority_id } = userData;
    
    const query = `
      INSERT INTO __user_authority (user_id, authority_id, created_at, updated_at)
      VALUES ($1, $2, NOW(), NOW())
      RETURNING *
    `;
    
    try {
      const result = await pool.query(query, [user_id, authority_id]);
      return new UserAuthority(result.rows[0]);
    } catch (error) {
      throw new Error(`Error creating user authority: ${error.message}`);
    }
  }
  static async findById(id) {
    const query = `
      SELECT ua.*, u.username, u.email, a.name as authority_name
      FROM __user_authority ua
      JOIN __user u ON ua.user_id = u.id
      JOIN __authority a ON ua.authority_id = a.id
      WHERE ua.id = $1
    `;
    
    try {
      const result = await pool.query(query, [id]);
      return result.rows.length > 0 ? new UserAuthority(result.rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding user authority: ${error.message}`);
    }
  }

  static async findByUserAndAuthority(userId, authorityId) {
    const query = `
      SELECT * FROM __user_authority 
      WHERE user_id = $1 AND authority_id = $2
    `;
    
    try {
      const result = await pool.query(query, [userId, authorityId]);
      return result.rows.length > 0 ? new UserAuthority(result.rows[0]) : null;
    } catch (error) {
      throw new Error(`Error finding user authority: ${error.message}`);
    }
  }
  static async findByUser(userId) {
    const query = `
      SELECT ua.*, a.name as authority_name, a.description as authority_description
      FROM __user_authority ua
      JOIN __authority a ON ua.authority_id = a.id
      WHERE ua.user_id = $1
      ORDER BY a.name
    `;
    
    try {
      const result = await pool.query(query, [userId]);
      return result.rows.map(row => new UserAuthority(row));
    } catch (error) {
      throw new Error(`Error finding user authorities: ${error.message}`);
    }
  }
  static async findByAuthority(authorityId) {
    const query = `
      SELECT ua.*, u.username, u.email, u.first_name, u.last_name
      FROM __user_authority ua
      JOIN __user u ON ua.user_id = u.id
      WHERE ua.authority_id = $1
      ORDER BY u.username
    `;
    
    try {
      const result = await pool.query(query, [authorityId]);
      return result.rows.map(row => new UserAuthority(row));
    } catch (error) {
      throw new Error(`Error finding authority users: ${error.message}`);
    }
  }
  static async findAll() {
    const query = `
      SELECT ua.*, u.username, u.email, a.name as authority_name
      FROM __user_authority ua
      JOIN __user u ON ua.user_id = u.id
      JOIN __authority a ON ua.authority_id = a.id
      ORDER BY u.username, a.name
    `;
    
    try {
      const result = await pool.query(query);
      return result.rows.map(row => new UserAuthority(row));
    } catch (error) {
      throw new Error(`Error finding all user authorities: ${error.message}`);
    }
  }
  async update(updateData) {
    const { user_id, authority_id } = updateData;
    
    const query = `
      UPDATE __user_authority 
      SET user_id = $1, authority_id = $2, updated_at = NOW()
      WHERE id = $3
      RETURNING *
    `;
    
    try {
      const result = await pool.query(query, [user_id, authority_id, this.id]);
      if (result.rows.length > 0) {
        Object.assign(this, result.rows[0]);
        return this;
      }
      return null;
    } catch (error) {
      throw new Error(`Error updating user authority: ${error.message}`);
    }
  }
  async delete() {
    const query = 'DELETE FROM __user_authority WHERE id = $1 RETURNING *';
    
    try {
      const result = await pool.query(query, [this.id]);
      return result.rows.length > 0;
    } catch (error) {
      throw new Error(`Error deleting user authority: ${error.message}`);
    }
  }
  static async deleteByUserAndAuthority(userId, authorityId) {
    const query = `
      DELETE FROM __user_authority 
      WHERE user_id = $1 AND authority_id = $2
      RETURNING *
    `;
    
    try {
      const result = await pool.query(query, [userId, authorityId]);
      return result.rows.length > 0;
    } catch (error) {
      throw new Error(`Error deleting user authority: ${error.message}`);
    }
  }
  static async getUsersWithAuthority(authorityName) {
    const query = `
      SELECT u.* FROM __user u
      JOIN __user_authority ua ON u.id = ua.user_id
      JOIN __authority a ON ua.authority_id = a.id
      WHERE a.name = $1
      ORDER BY u.username
    `;
    
    try {
      const result = await pool.query(query, [authorityName]);
      return result.rows;
    } catch (error) {
      throw new Error(`Error finding users with authority: ${error.message}`);
    }
  }
  static async getUserAuthorities(userId) {
    const query = `
      SELECT a.* FROM __authority a
      JOIN __user_authority ua ON a.id = ua.authority_id
      WHERE ua.user_id = $1
      ORDER BY a.name
    `;
    
    try {
      const result = await pool.query(query, [userId]);
      return result.rows;
    } catch (error) {
      throw new Error(`Error finding user authorities: ${error.message}`);
    }
  }
  static async hasAuthority(userId, authorityName) {
    const query = `
      SELECT COUNT(*) as count FROM __user_authority ua
      JOIN __authority a ON ua.authority_id = a.id
      WHERE ua.user_id = $1 AND a.name = $2
    `;
    
    try {
      const result = await pool.query(query, [userId, authorityName]);
      return parseInt(result.rows[0].count) > 0;
    } catch (error) {
      throw new Error(`Error checking user authority: ${error.message}`);
    }
  }

  static async grantAuthority(userId, authorityId) {
    // Check if already exists
    const existing = await this.findByUserAndAuthority(userId, authorityId);
    if (existing) {
      throw new Error('User already has this authority');
    }
    
    return await this.create({ user_id: userId, authority_id: authorityId });
  }

  static async revokeAuthority(userId, authorityId) {
    return await this.deleteByUserAndAuthority(userId, authorityId);
  }

  // Static query method for raw SQL queries
  static async query(queryString, params = []) {
    try {
      const result = await pool.query(queryString, params);
      return result;
    } catch (error) {
      throw new Error(`Error executing query: ${error.message}`);
    }
  }
  // Static delete method by ID
  static async delete(id) {
    const query = 'DELETE FROM __user_authority WHERE id = $1 RETURNING *';
    
    try {
      const result = await pool.query(query, [id]);
      return result.rows.length > 0;
    } catch (error) {
      throw new Error(`Error deleting user authority: ${error.message}`);
    }
  }

  toJSON() {
    return {
      id: this.id,
      user_id: this.user_id,
      authority_id: this.authority_id,
      created_at: this.created_at,
      updated_at: this.updated_at,
      username: this.username,
      email: this.email,
      authority_name: this.authority_name,
      authority_description: this.authority_description,
      first_name: this.first_name,
      last_name: this.last_name
    };
  }
}

module.exports = UserAuthority;
