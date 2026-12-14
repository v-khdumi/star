const express = require('express');
const pool = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const {
  createProduction, updateProduction, createInstitution, updateInstitution, createWork, updateWork
} = require('./general');

const catalogApprovalWriters = new Map([
  ['production', { create: createProduction, update: updateProduction }],
  ['institution', { create: createInstitution, update: updateInstitution }],
  ['work', { create: createWork, update: updateWork }]
]);

const router = express.Router();

// Apply authentication middleware to all admin routes
router.use(authenticateToken);
router.use(requireAdmin);

// ============= DASHBOARD STATISTICS =============

// Get dashboard statistics
router.get('/dashboard/stats', async (req, res) => {
  try {
    console.log('📊 Admin dashboard stats requested by user:', req.user?.email);
    
    const statsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM directus_users WHERE status = 'active') as active_users,
        (SELECT COUNT(*) FROM directus_users WHERE status = 'pending') as pending_users,
        (SELECT COUNT(*) FROM directus_users WHERE role = (SELECT id FROM directus_roles WHERE name = 'Administrator')) as admin_users,
        (SELECT COUNT(*) FROM directus_users WHERE role = (SELECT id FROM directus_roles WHERE name = 'editor')) as editor_users,
        (SELECT COUNT(*) FROM directus_users) as total_users,
        (SELECT COUNT(*) FROM __institution) as total_institutions,
        (SELECT COUNT(*) FROM __person) as total_persons,
        (SELECT COUNT(*) FROM __production) as total_productions,
        (SELECT COUNT(*) FROM __work) as total_works,        -- Completeness metrics
        (SELECT COUNT(*) FROM __person WHERE 
          biography IS NULL OR biography = '' OR 
          image_url IS NULL OR image_url = '' OR 
          birth_year IS NULL OR birth_place IS NULL OR birth_place = ''
        ) as persons_incomplete,
        (SELECT COUNT(*) FROM __institution WHERE 
          description IS NULL OR description = '' OR 
          image_url IS NULL OR image_url = '' OR 
          address IS NULL OR address = ''
        ) as institutions_incomplete,
        (SELECT COUNT(*) FROM __production WHERE 
          description IS NULL OR description = '' OR 
          image_url IS NULL OR image_url = '' OR 
          premiere_date IS NULL OR venue IS NULL OR venue = ''
        ) as productions_incomplete,
        (SELECT COUNT(*) FROM __work WHERE 
          description IS NULL OR description = '' OR 
          image_url IS NULL OR image_url = '' OR 
          created_at IS NULL OR genre IS NULL OR genre = ''
        ) as works_incomplete,        -- Recent activity (last 7 days) - using available date columns
        (SELECT COUNT(*) FROM directus_users WHERE last_access >= NOW() - INTERVAL '7 days') as recent_users,
        0 as recent_persons,  -- No date_created column available
        0 as recent_institutions,  -- No date_created column available  
        0 as recent_productions,  -- No date_created column available
        0 as recent_works  -- No date_created column available
    `;
    
    const result = await pool.query(statsQuery);
    const stats = result.rows[0];
    
    const responseData = {
      success: true,
      data: {
        users: {
          total: parseInt(stats.total_users),
          active: parseInt(stats.active_users),
          pending: parseInt(stats.pending_users),
          admins: parseInt(stats.admin_users),
          editors: parseInt(stats.editor_users)
        },
        institutions: {
          total: parseInt(stats.total_institutions)
        },
        content: {
          persons: parseInt(stats.total_persons),
          productions: parseInt(stats.total_productions),
          works: parseInt(stats.total_works),
          total: parseInt(stats.total_persons) + parseInt(stats.total_productions) + parseInt(stats.total_works)
        },
        completeness: {
          personsWithMissingInfo: parseInt(stats.persons_incomplete),
          institutionsWithMissingInfo: parseInt(stats.institutions_incomplete),
          productionsWithMissingInfo: parseInt(stats.productions_incomplete),
          worksWithMissingInfo: parseInt(stats.works_incomplete)
        },
        recent: {
          newUsers: parseInt(stats.recent_users),
          newPersons: parseInt(stats.recent_persons),
          newInstitutions: parseInt(stats.recent_institutions),
          newProductions: parseInt(stats.recent_productions),
          newWorks: parseInt(stats.recent_works),
          newContent: parseInt(stats.recent_persons) + parseInt(stats.recent_institutions) + parseInt(stats.recent_productions) + parseInt(stats.recent_works)
        }
      }
    };
    
    console.log('📊 Sending admin stats response:', responseData);
    res.json(responseData);
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch dashboard statistics' });
  }
});

// Get data completeness metrics
router.get('/dashboard/completeness', async (req, res) => {
  try {    const completenessQuery = `
      SELECT 
        'persons' as type,
        COUNT(*) as total,
        COUNT(CASE WHEN biography IS NULL OR biography = '' THEN 1 END) as missing_description,
        COUNT(CASE WHEN image_url IS NULL OR image_url = '' THEN 1 END) as missing_image,
        COUNT(CASE WHEN birth_year IS NULL THEN 1 END) as missing_birth_date
      FROM __person
      UNION ALL
      SELECT 
        'productions' as type,
        COUNT(*) as total,
        COUNT(CASE WHEN description IS NULL OR description = '' THEN 1 END) as missing_description,
        COUNT(CASE WHEN image_url IS NULL OR image_url = '' THEN 1 END) as missing_image,
        COUNT(CASE WHEN premiere_date IS NULL THEN 1 END) as missing_premiere_date
      FROM __production
      UNION ALL
      SELECT 
        'works' as type,
        COUNT(*) as total,
        COUNT(CASE WHEN description IS NULL OR description = '' THEN 1 END) as missing_description,
        COUNT(CASE WHEN image_url IS NULL OR image_url = '' THEN 1 END) as missing_image,
        COUNT(CASE WHEN created_at IS NULL THEN 1 END) as missing_creation_date
      FROM __work
    `;
    
    const result = await pool.query(completenessQuery);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching data completeness:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch data completeness' });
  }
});

// ============= USER MANAGEMENT =============

// Get all users with enhanced filtering
router.get('/users', async (req, res) => {
  try {
    console.log('Admin users endpoint called with query:', req.query);
    const { page = 1, limit = 50, search, status, role, institution_id } = req.query;
    const offset = (page - 1) * limit;    // First, get users without the problematic JOIN to avoid UUID vs integer type error
    let query = `
      SELECT u.*
      FROM directus_users u
      WHERE 1=1
    `;
    
    const params = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND (u.first_name ILIKE $${paramIndex} OR u.last_name ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }    if (status && status !== 'all') {
      query += ` AND u.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (institution_id) {
      query += ` AND u.institution_id = $${paramIndex}`;
      params.push(institution_id);
      paramIndex++;
    }    query += ` ORDER BY u.last_access DESC NULLS LAST LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    console.log('Executing users query:', query);
    console.log('With params:', params);

    const result = await pool.query(query, params);
    console.log('Users query result count:', result.rows.length);    // Now get roles and institution names for each user separately with proper type handling
    const usersWithRoles = await Promise.all(result.rows.map(async (user) => {
      let role_name = null;
      let institution_name = null;

      // Fetch role name
      if (user.role) {
        try {
          // Try UUID format first
          const roleResult = await pool.query(
            'SELECT name FROM directus_roles WHERE id = $1',
            [user.role]
          );
          
          if (roleResult.rows.length > 0) {
            role_name = roleResult.rows[0].name;
          } else if (!isNaN(user.role)) {
            // If no result and role looks like a number, try casting
            const roleResultInt = await pool.query(
              'SELECT name FROM directus_roles WHERE id = $1::integer',
              [user.role]
            );
            
            if (roleResultInt.rows.length > 0) {
              role_name = roleResultInt.rows[0].name;
            }
          }
        } catch (error) {
          console.error('Error fetching role for user:', user.id, error.message);
        }
      }

      // Fetch institution name
      if (user.institution_id) {
        try {
          // Try with institution_id as-is first
          const instResult = await pool.query(
            'SELECT name FROM __institution WHERE id = $1',
            [user.institution_id]
          );
          
          if (instResult.rows.length > 0) {
            institution_name = instResult.rows[0].name;
          } else {
            // If institution_id is UUID and id is integer, try casting
            if (user.institution_id.length === 36) { // UUID length
              const instResultCast = await pool.query(
                'SELECT name FROM __institution WHERE id = $1::integer',
                [user.institution_id]
              );
              
              if (instResultCast.rows.length > 0) {
                institution_name = instResultCast.rows[0].name;
              }
            }
          }
        } catch (error) {
          console.error('Error fetching institution for user:', user.id, error.message);
        }
      }

      return { 
        ...user, 
        role_name, 
        institution_name 
      };
    }));    // Filter by role if specified
    let filteredUsers = usersWithRoles;
    if (role && role !== 'all') {
      filteredUsers = usersWithRoles.filter(user => user.role_name === role);
    }

    // Get total count with same filters (without role filter to avoid JOIN)
    let countQuery = `
      SELECT COUNT(*) 
      FROM directus_users u
      WHERE 1=1
    `;
    const countParams = [];
    let countParamIndex = 1;

    if (search) {
      countQuery += ` AND (u.first_name ILIKE $${countParamIndex} OR u.last_name ILIKE $${countParamIndex} OR u.email ILIKE $${countParamIndex})`;
      countParams.push(`%${search}%`);
      countParamIndex++;
    }    if (status && status !== 'all') {
      countQuery += ` AND u.status = $${countParamIndex}`;
      countParams.push(status);
      countParamIndex++;
    }

    if (institution_id) {
      countQuery += ` AND u.institution_id = $${countParamIndex}`;
      countParams.push(institution_id);
      countParamIndex++;
    }

    console.log('Executing count query:', countQuery);
    console.log('With count params:', countParams);

    const countResult = await pool.query(countQuery, countParams);
    let totalCount = parseInt(countResult.rows[0].count);
      // If role filter was applied, adjust the total count
    if (role && role !== 'all') {
      totalCount = filteredUsers.length;
    }

    console.log('Total count:', totalCount);
    console.log('Filtered users count:', filteredUsers.length);

    res.json({
      success: true,
      data: filteredUsers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch users' });
  }
});

// Create new editor
router.post('/users/editor', async (req, res) => {
  try {
    const { email, first_name, last_name, institution_id, auto_approve = false } = req.body;

    if (!email || !first_name || !last_name || !institution_id) {
      return res.status(400).json({ 
        success: false, 
        error: 'Email, first name, last name, and institution are required' 
      });
    }

    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT id FROM directus_users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({ 
        success: false, 
        error: 'A user with this email already exists' 
      });
    }

    // Get editor role ID
    const roleResult = await pool.query(
      'SELECT id FROM directus_roles WHERE name = $1',
      ['editor']
    );

    if (roleResult.rows.length === 0) {
      return res.status(500).json({ 
        success: false, 
        error: 'editor role not found' 
      });
    }    const editorRoleId = roleResult.rows[0].id;
    const status = auto_approve ? 'active' : 'pending';

    // Create the user
    const userResult = await pool.query(`
      INSERT INTO directus_users 
      (id, email, first_name, last_name, role, institution_id, status)
      VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [email, first_name, last_name, editorRoleId, institution_id, status]);    res.json({
      success: true,
      data: userResult.rows[0],
      message: auto_approve ? 'Editor created and approved' : 'Editor created, pending approval'
    });
  } catch (error) {
    console.error('Error creating editor:', error);
    res.status(500).json({ success: false, error: 'Failed to create editor' });
  }
});

// Create new administrator
router.post('/users/admin', async (req, res) => {
  try {
    const { email, first_name, last_name, institution_id, auto_approve = true } = req.body; // Admins are usually auto-approved

    if (!email || !first_name || !last_name) {
      return res.status(400).json({ 
        success: false, 
        error: 'Email, first name, and last name are required' 
      });
    }

    // Check if user already exists
    const existingUser = await pool.query(
      'SELECT id FROM directus_users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({ 
        success: false, 
        error: 'A user with this email already exists' 
      });
    }

    // Get Administrator role ID
    const roleResult = await pool.query(
      'SELECT id FROM directus_roles WHERE name = $1',
      ['Administrator']
    );

    if (roleResult.rows.length === 0) {
      return res.status(500).json({ 
        success: false, 
        error: 'Administrator role not found' 
      });
    }

    const adminRoleId = roleResult.rows[0].id;
    const status = auto_approve ? 'active' : 'pending';

    // Create the user (institution_id is optional for admins)
    const userResult = await pool.query(`
      INSERT INTO directus_users 
      (id, email, first_name, last_name, role, institution_id, status)
      VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [email, first_name, last_name, adminRoleId, institution_id || null, status]);

    res.json({
      success: true,
      data: userResult.rows[0],
      message: auto_approve ? 'Administrator created and approved' : 'Administrator created, pending approval'
    });
  } catch (error) {
    console.error('Error creating administrator:', error);
    res.status(500).json({ success: false, error: 'Failed to create administrator' });
  }
});

// Approve user
router.post('/users/:userId/approve', async (req, res) => {
  try {
    const { userId } = req.params;
    const { institution_id } = req.body;

    let updateQuery = 'UPDATE directus_users SET status = $1';
    let params = ['active'];
    let paramIndex = 2;

    if (institution_id) {
      updateQuery += `, institution_id = $${paramIndex}`;
      params.push(institution_id);
      paramIndex++;
    }

    updateQuery += ` WHERE id = $${paramIndex} RETURNING *`;
    params.push(userId);

    const result = await pool.query(updateQuery, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'User approved successfully'
    });
  } catch (error) {
    console.error('Error approving user:', error);
    res.status(500).json({ success: false, error: 'Failed to approve user' });
  }
});

// Reject user
router.post('/users/:userId/reject', async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;
    console.log('Rejecting user with reason:', reason);

    const result = await pool.query(`
      UPDATE directus_users 
      SET status = 'rejected' 
      WHERE id = $1 
      RETURNING *
    `, [userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    // TODO: Send rejection email with reason

    res.json({
      success: true,
      data: result.rows[0],
      message: 'User rejected successfully'
    });
  } catch (error) {
    console.error('Error rejecting user:', error);
    res.status(500).json({ success: false, error: 'Failed to reject user' });
  }
});

// Toggle user status (activate/deactivate)
router.post('/users/:userId/toggle-status', async (req, res) => {
  try {
    const { userId } = req.params;
    const { active } = req.body;

    const newStatus = active ? 'active' : 'inactive';

    const result = await pool.query(`
      UPDATE directus_users 
      SET status = $1 
      WHERE id = $2 
      RETURNING *
    `, [newStatus, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: `User ${active ? 'activated' : 'deactivated'} successfully`
    });
  } catch (error) {
    console.error('Error toggling user status:', error);
    res.status(500).json({ success: false, error: 'Failed to update user status' });
  }
});

// ============= REGISTRATION LINKS MANAGEMENT =============

// Get all registration links
router.get('/registration-links', async (req, res) => {
  try {    // Auto-create table if it doesn't exist
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS registration_links (
          id SERIAL PRIMARY KEY,
          token VARCHAR(64) UNIQUE NOT NULL,
          description TEXT NOT NULL,
          institution_id INTEGER,
          expires_at TIMESTAMP NULL,
          max_uses INTEGER DEFAULT NULL,
          current_uses INTEGER DEFAULT 0,
          is_active BOOLEAN DEFAULT true,
          created_by UUID,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
      );
    `;
    
    await pool.query(createTableSQL);
    
    // Update existing table if needed - change created_by type to UUID
    try {
      await pool.query('ALTER TABLE registration_links ALTER COLUMN created_by TYPE UUID USING created_by::text::uuid');
    } catch (alterError) {
      // If column doesn't exist or conversion fails, add it as UUID
      try {
        await pool.query('ALTER TABLE registration_links ADD COLUMN IF NOT EXISTS created_by UUID');
      } catch (addError) {
        console.log('Column handling completed');
      }
    }
    
    // Create indexes if they don't exist
    await pool.query('CREATE INDEX IF NOT EXISTS idx_registration_links_token ON registration_links(token)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_registration_links_institution ON registration_links(institution_id)');
    await pool.query('CREATE INDEX IF NOT EXISTS idx_registration_links_active ON registration_links(is_active)');
    
    // Add institution_id to directus_users if not exists
    await pool.query('ALTER TABLE directus_users ADD COLUMN IF NOT EXISTS institution_id INTEGER');
    
    console.log('✅ Registration links table setup completed');
    
    const query = `
      SELECT rl.*, i.name as institution_name, u.first_name || ' ' || u.last_name as created_by_name
      FROM registration_links rl
      LEFT JOIN __institution i ON rl.institution_id = i.id
      LEFT JOIN directus_users u ON rl.created_by = u.id
      ORDER BY rl.created_at DESC
    `;
    
    const result = await pool.query(query);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching registration links:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch registration links' });
  }
});

// Create registration link
router.post('/registration-links', async (req, res) => {
  try {
    console.log('📝 Creating registration link with data:', req.body);
    console.log('👤 Created by user:', req.user?.id);
    
    const { description, institution_id, expires_at, max_uses, role } = req.body;
    const created_by = req.user.id;

    if (!institution_id) {
      console.log('❌ Validation failed - missing required fields:', {
        institution_id: !!institution_id
      });
      return res.status(400).json({ 
        success: false, 
        error: 'Institution is required' 
      });
    }    console.log('✅ Validation passed, generating token...');

    // Generate unique token
    const crypto = require('crypto');
    const token = crypto.randomBytes(32).toString('hex');
    
    console.log('🔑 Generated token:', token);
    console.log('💾 Inserting into database with params:', [token, description || `Link for ${role}`, institution_id, expires_at, max_uses, created_by]);

    const result = await pool.query(`
      INSERT INTO registration_links 
      (token, description, institution_id, expires_at, max_uses, created_by, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW())
      RETURNING *
    `, [token, description || `Link for ${role}`, institution_id, expires_at, max_uses, created_by]);

    console.log('✅ Registration link created successfully:', result.rows[0]);

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Registration link created successfully'
    });
  } catch (error) {
    console.error('Error creating registration link:', error);
    res.status(500).json({ success: false, error: 'Failed to create registration link' });
  }
});

// Deactivate registration link
router.post('/registration-links/:linkId/deactivate', async (req, res) => {
  try {
    const { linkId } = req.params;

    const result = await pool.query(`
      UPDATE registration_links 
      SET is_active = false, updated_at = NOW() 
      WHERE id = $1 
      RETURNING *
    `, [linkId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Registration link not found' });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Registration link deactivated successfully'
    });
  } catch (error) {
    console.error('Error deactivating registration link:', error);
    res.status(500).json({ success: false, error: 'Failed to deactivate registration link' });
  }
});

// ============= INSTITUTIONS MANAGEMENT =============

// Get institutions for admin
router.get('/institutions', async (req, res) => {
  try {    // Note: __person doesn't have institution_id, need to get it through __cast -> __production
    // __work doesn't have institution_id, need to get it through __production
    const query = `
      SELECT i.*, 
             COUNT(DISTINCT u.id) as user_count,
             COUNT(DISTINCT p.id) as person_count,
             COUNT(DISTINCT pr.id) as production_count,
             COUNT(DISTINCT w.id) as work_count
      FROM __institution i
      LEFT JOIN directus_users u ON i.id = u.institution_id
      LEFT JOIN __production pr ON i.id = pr.institution_id
      LEFT JOIN __cast c ON pr.id = c.production_id
      LEFT JOIN __person p ON c.performer_id = p.id
      LEFT JOIN __work w ON pr.work_id = w.id
      GROUP BY i.id, i.name, i.description, i.narrative, i.email
      ORDER BY i.name
    `;
    
    const result = await pool.query(query);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching institutions for admin:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch institutions' });
  }
});

// Get institution statistics
router.get('/institutions/:institutionId/stats', async (req, res) => {
  try {
    const { institutionId } = req.params;    // Note: __person doesn't have institution_id, need to get it through __cast -> __production
    // __work doesn't have institution_id, need to get it through __production
    const statsQuery = `
      SELECT 
        (SELECT COUNT(DISTINCT p.id) 
         FROM __person p 
         JOIN __cast c ON p.id = c.performer_id 
         JOIN __production prod ON c.production_id = prod.id 
         WHERE prod.institution_id = $1) as persons_count,
        (SELECT COUNT(*) FROM __production WHERE institution_id = $1) as productions_count,
        (SELECT COUNT(DISTINCT w.id) 
         FROM __work w 
         JOIN __production prod ON w.id = prod.work_id 
         WHERE prod.institution_id = $1) as works_count,
        (SELECT COUNT(*) FROM directus_users WHERE institution_id = $1) as users_count,
        (SELECT COUNT(*) FROM directus_users WHERE institution_id = $1 AND status = 'active') as active_users_count
    `;
    
    const result = await pool.query(statsQuery, [institutionId]);
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching institution stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch institution statistics' });
  }
});

// ============= CONTENT STATISTICS =============

// Get content statistics by institution
router.get('/content/stats-by-institution', async (req, res) => {
  try {
    // Note: __person doesn't have institution_id, need to get it through __cast -> __production
    // __work doesn't have institution_id, need to get it through __production
    const query = `
      SELECT 
        i.id as institution_id,
        i.name as institution_name,
        COUNT(DISTINCT p.id) as persons_count,
        COUNT(DISTINCT pr.id) as productions_count,
        COUNT(DISTINCT w.id) as works_count
      FROM __institution i
      LEFT JOIN __production pr ON i.id = pr.institution_id
      LEFT JOIN __cast c ON pr.id = c.production_id
      LEFT JOIN __person p ON c.performer_id = p.id
      LEFT JOIN __work w ON pr.work_id = w.id
      GROUP BY i.id, i.name
      ORDER BY i.name
    `;
    
    const result = await pool.query(query);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching content stats by institution:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch content statistics' });
  }
});

// Get incomplete content
router.get('/content/incomplete/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const { limit = 50 } = req.query;

    let query;
    let tableName;
    let fields;

    switch (type) {
      case 'persons':
        tableName = '__person';
        fields = 'id, first_name || \' \' || last_name as name, institution_id, created_by';
        break;
      case 'productions':
        tableName = '__production';
        fields = 'id, title as name, institution_id, created_by';
        break;
      case 'works':
        tableName = '__work';
        fields = 'id, title as name, institution_id, created_by';
        break;
      default:
        return res.status(400).json({ success: false, error: 'Invalid content type' });
    }

    query = `
      SELECT ${fields},
             CASE 
               WHEN description IS NULL OR description = '' THEN 0 
               ELSE 1 
             END +
             CASE 
               WHEN image_url IS NULL OR image_url = '' THEN 0 
               ELSE 1 
             END as completion_score
      FROM ${tableName}
      WHERE (description IS NULL OR description = '' OR image_url IS NULL OR image_url = '')
      ORDER BY completion_score ASC
      LIMIT $1
    `;
    
    const result = await pool.query(query, [limit]);
    
    // Calculate completion percentage
    const enrichedData = result.rows.map(item => ({
      ...item,
      completion_percentage: Math.round((item.completion_score / 2) * 100)
    }));
    
    res.json({
      success: true,
      data: enrichedData
    });
  } catch (error) {
    console.error('Error fetching incomplete content:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch incomplete content' });
  }
});

// ============= SYSTEM HEALTH =============

// Verify admin access
router.get('/verify-access', async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'Admin access verified',
      user: {
        id: req.user.id,
        email: req.user.email,
        role: req.user.role
      }
    });
  } catch (error) {
    console.error('Error verifying admin access:', error);
    res.status(500).json({ success: false, error: 'Failed to verify access' });
  }
});

// Fix institution assignment for editors
router.post('/fix-editor-institution/:userId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { institution_id } = req.body;
    
    console.log('🔧 Fixing institution for user:', userId);
    console.log('🏛️ Setting institution to:', institution_id);
    
    // Verify user exists and is a editor
    const userCheck = await pool.query(`
      SELECT u.id, u.email, u.first_name, u.last_name, u.institution_id, r.name as role_name
      FROM directus_users u
      LEFT JOIN directus_roles r ON u.role = r.id
      WHERE u.id = $1
    `, [userId]);
    
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    const user = userCheck.rows[0];
    console.log('👤 User found:', user);
    
    // Verify institution exists
    const instCheck = await pool.query('SELECT id, name FROM __institution WHERE id = $1', [institution_id]);
    if (instCheck.rows.length === 0) {
      return res.status(400).json({ success: false, error: 'Institution not found' });
    }
    
    const institution = instCheck.rows[0];
    console.log('🏛️ Institution found:', institution);
    
    // Update user institution
    const updateResult = await pool.query(`
      UPDATE directus_users 
      SET institution_id = $1 
      WHERE id = $2 
      RETURNING id, email, first_name, last_name, institution_id
    `, [institution_id, userId]);
    
    if (updateResult.rows.length > 0) {
      console.log('✅ User institution updated successfully');
      res.json({
        success: true,
        data: {
          user: updateResult.rows[0],
          institution: institution
        },
        message: `Institution updated to "${institution.name}"`
      });
    } else {
      res.status(500).json({ success: false, error: 'Failed to update user' });
    }
    
  } catch (error) {
    console.error('❌ Error fixing editor institution:', error);
    res.status(500).json({ success: false, error: 'Failed to fix institution assignment' });
  }
});

// ============= REPORTS =============

// Generate user activity report
router.get('/reports/user-activity', async (req, res) => {
  try {
    const { start_date, end_date, format = 'json' } = req.query;
    
    console.log('📊 Generating user activity report:', { start_date, end_date, format });
    
    if (!start_date || !end_date) {
      return res.status(400).json({ 
        success: false, 
        error: 'Start date and end date are required' 
      });
    }    // Get user activity data
    const activityQuery = `
      SELECT 
        u.email,
        u.first_name,
        u.last_name,
        u.status,
        u.last_access,
        u.role,
        u.institution_id
      FROM directus_users u
      WHERE u.last_access >= $1::date OR u.last_access IS NOT NULL
      ORDER BY u.last_access DESC NULLS LAST
    `;

    const result = await pool.query(activityQuery, [start_date]);
    
    // Now get roles and institution names for each user separately
    const usersWithDetails = await Promise.all(result.rows.map(async (user) => {
      let role_name = null;
      let institution_name = null;

      // Fetch role name
      if (user.role) {
        try {
          const roleResult = await pool.query(
            'SELECT name FROM directus_roles WHERE id = $1',
            [user.role]
          );
          if (roleResult.rows.length > 0) {
            role_name = roleResult.rows[0].name;
          }
        } catch (error) {
          console.error('Error fetching role for user:', user.id, error.message);
        }
      }

      // Fetch institution name
      if (user.institution_id) {
        try {
          const instResult = await pool.query(
            'SELECT name FROM __institution WHERE id = $1',
            [user.institution_id]
          );
          if (instResult.rows.length > 0) {
            institution_name = instResult.rows[0].name;
          }
        } catch (error) {          console.error('Error fetching institution for user:', user.email, error.message);
        }
      }

      return { 
        email: user.email,
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        status: user.status,
        last_access: user.last_access,
        role_name: role_name || 'N/A', 
        institution_name: institution_name || 'N/A'
      };
    }));
    
    const reportData = {
      generated_at: new Date().toISOString(),
      period: {
        start_date,
        end_date
      },
      summary: {
        total_users: usersWithDetails.length,
        active_users: usersWithDetails.filter(u => u.last_access && u.last_access >= start_date).length,
        new_users: 0 // Can't determine new users without created_at column
      },
      users: usersWithDetails
    };    if (format === 'csv') {
      // Convert to CSV format
      const csvHeaders = 'Email,First Name,Last Name,Role,Institution,Status,Last Access\\n';
      const csvRows = usersWithDetails.map(user => 
        `"${user.email}","${user.first_name || ''}","${user.last_name || ''}","${user.role_name || ''}","${user.institution_name || ''}","${user.status}","${user.last_access || ''}"`
      ).join('\\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="user-activity-report.csv"');
      return res.send(csvHeaders + csvRows);
    }

    res.json({
      success: true,
      data: reportData
    });
  } catch (error) {
    console.error('Error generating user activity report:', error);
    res.status(500).json({ success: false, error: 'Failed to generate user activity report' });
  }
});

// Generate content report
router.get('/reports/content', async (req, res) => {
  try {
    const { start_date, end_date, institution_id, format = 'json' } = req.query;
    
    console.log('📊 Generating content report:', { start_date, end_date, institution_id, format });
    
    if (!start_date || !end_date) {
      return res.status(400).json({ 
        success: false, 
        error: 'Start date and end date are required' 
      });
    }

    let institutionFilter = '';
    let queryParams = [];
    
    if (institution_id) {
      institutionFilter = ' WHERE i.id = $1';
      queryParams.push(institution_id);
    }    // Get content statistics by institution
    // Note: __person doesn't have institution_id, need to get it through __cast -> __production
    // __work doesn't have institution_id, need to get it through __production
    const contentQuery = `
      SELECT 
        i.name as institution_name,
        it.name as institution_type,
        i.city,
        COUNT(DISTINCT p.id) as persons_count,
        COUNT(DISTINCT pr.id) as productions_count,
        COUNT(DISTINCT w.id) as works_count
      FROM __institution i
      LEFT JOIN __institution_type it ON i.type_id = it.id
      LEFT JOIN __production pr ON i.id = pr.institution_id
      LEFT JOIN __cast c ON pr.id = c.production_id
      LEFT JOIN __person p ON c.performer_id = p.id
      LEFT JOIN __work w ON pr.work_id = w.id
      ${institutionFilter}
      GROUP BY i.id, i.name, it.name, i.city
      ORDER BY i.name
    `;

    const result = await pool.query(contentQuery, queryParams);
    
    const reportData = {
      generated_at: new Date().toISOString(),
      period: {
        start_date,
        end_date
      },
      filters: {
        institution_id: institution_id || null
      },
      summary: {
        total_institutions: result.rows.length,
        total_persons: result.rows.reduce((sum, row) => sum + parseInt(row.persons_count), 0),
        total_productions: result.rows.reduce((sum, row) => sum + parseInt(row.productions_count), 0),
        total_works: result.rows.reduce((sum, row) => sum + parseInt(row.works_count), 0)
      },
      institutions: result.rows
    };

    if (format === 'csv') {
      // Convert to CSV format
      const csvHeaders = 'Institution Name,Type,City,Persons,Productions,Works\\n';
      const csvRows = result.rows.map(inst => 
        `"${inst.institution_name}","${inst.institution_type || ''}","${inst.city || ''}","${inst.persons_count}","${inst.productions_count}","${inst.works_count}"`
      ).join('\\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="content-report.csv"');
      return res.send(csvHeaders + csvRows);
    }

    res.json({
      success: true,
      data: reportData
    });
  } catch (error) {
    console.error('Error generating content report:', error);
    res.status(500).json({ success: false, error: 'Failed to generate content report' });
  }
});

// Generate institution report
router.get('/reports/institutions', async (req, res) => {
  try {
    const { format = 'json' } = req.query;
    
    console.log('📊 Generating institution report, format:', format);    // Get comprehensive institution data
    // Note: __person doesn't have institution_id, need to get it through __cast -> __production
    // __work doesn't have institution_id, need to get it through __production
    const institutionQuery = `
      SELECT 
        i.name,
        it.name as institution_type,
        i.city,
        i.county,
        i.telephone as phone,
        i.email,
        i.website,
        COUNT(DISTINCT p.id) as person_count,
        COUNT(DISTINCT pr.id) as production_count,
        COUNT(DISTINCT w.id) as work_count
      FROM __institution i
      LEFT JOIN __institution_type it ON i.type_id = it.id
      LEFT JOIN __production pr ON i.id = pr.institution_id
      LEFT JOIN __cast c ON pr.id = c.production_id
      LEFT JOIN __person p ON c.performer_id = p.id
      LEFT JOIN __work w ON pr.work_id = w.id
      GROUP BY i.id, i.name, it.name, 
               i.city, i.county, i.telephone, i.email, i.website
      ORDER BY i.name
    `;

    const result = await pool.query(institutionQuery);
      const reportData = {
      generated_at: new Date().toISOString(),
      summary: {
        total_institutions: result.rows.length,
        institutions_with_users: result.rows.filter(i => parseInt(i.user_count) > 0).length,
        total_users: result.rows.reduce((sum, row) => sum + parseInt(row.user_count), 0),
        total_content: result.rows.reduce((sum, row) => sum + parseInt(row.person_count) + parseInt(row.production_count) + parseInt(row.work_count), 0)
      },
      institutions: result.rows
    };

    if (format === 'csv') {
      // Convert to CSV format
      const csvHeaders = 'Name,Type,City,County,Phone,Email,Website,Persons,Productions,Works\\n';
      const csvRows = result.rows.map(inst => 
        `"${inst.name}","${inst.institution_type || ''}","${inst.city || ''}","${inst.county || ''}","${inst.phone || ''}","${inst.email || ''}","${inst.website || ''}","${inst.person_count}","${inst.production_count}","${inst.work_count}"`
      ).join('\\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="institutions-report.csv"');
      return res.send(csvHeaders + csvRows);
    }

    res.json({
      success: true,
      data: reportData
    });
  } catch (error) {
    console.error('Error generating institution report:', error);
    res.status(500).json({ success: false, error: 'Failed to generate institution report' });
  }
});

// ============= AI MANAGEMENT =============

// Get AI settings
router.get('/ai/settings', async (req, res) => {
  try {
    console.log('🤖 Getting AI settings for user:', req.user?.email);
    
    // Check if AI settings table exists, create if not
    const checkTableQuery = `
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'ai_settings'
      );
    `;
    
    const tableExists = await pool.query(checkTableQuery);
    
    if (!tableExists.rows[0].exists) {
      // Create AI settings table
      const createTableQuery = `
        CREATE TABLE ai_settings (
          id SERIAL PRIMARY KEY,
          enabled BOOLEAN DEFAULT true,
          max_tokens INTEGER DEFAULT 1500,
          temperature DECIMAL(3,2) DEFAULT 0.7,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_by UUID REFERENCES directus_users(id)
        );
        
        INSERT INTO ai_settings (enabled, max_tokens, temperature) 
        VALUES (true, 1500, 0.7);
      `;
      
      await pool.query(createTableQuery);
      console.log('✅ AI settings table created');
    }
    
    // Get current AI settings
    const settingsQuery = 'SELECT * FROM ai_settings ORDER BY id DESC LIMIT 1';
    const result = await pool.query(settingsQuery);
    
    const settings = result.rows[0] || {
      enabled: true,
      max_tokens: 1500,
      temperature: 0.7
    };
    
    res.json({
      success: true,
      data: {
        settings: {
          enabled: settings.enabled,
          maxTokens: settings.max_tokens,
          temperature: settings.temperature
        },
        environmentModel: process.env.AI_MODEL || 'gpt-3.5-turbo'
      }
    });
  } catch (error) {
    console.error('❌ Error getting AI settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get AI settings'
    });
  }
});

// Update AI settings
router.put('/ai/settings', async (req, res) => {
  try {
    console.log('🤖 Updating AI settings for user:', req.user?.email);
    console.log('New settings:', req.body);
    
    const { enabled, maxTokens, temperature } = req.body;
    
    // Validate input
    if (typeof enabled !== 'boolean') {
      return res.status(400).json({
        success: false,
        error: 'enabled must be a boolean'
      });
    }
    
    if (maxTokens && (typeof maxTokens !== 'number' || maxTokens < 100 || maxTokens > 4000)) {
      return res.status(400).json({
        success: false,
        error: 'maxTokens must be a number between 100 and 4000'
      });
    }
    
    if (temperature && (typeof temperature !== 'number' || temperature < 0 || temperature > 2)) {
      return res.status(400).json({
        success: false,
        error: 'temperature must be a number between 0 and 2'
      });
    }
      // Update AI settings
    const updateQuery = `
      UPDATE ai_settings 
      SET 
        enabled = $1, 
        max_tokens = $2, 
        temperature = $3, 
        updated_at = CURRENT_TIMESTAMP
      WHERE id = (SELECT id FROM ai_settings ORDER BY id DESC LIMIT 1)
    `;
    
    await pool.query(updateQuery, [
      enabled,
      maxTokens || 1500,
      temperature || 0.7
    ]);
    
    console.log('✅ AI settings updated successfully');
    
    res.json({
      success: true,
      message: 'AI settings updated successfully'
    });
  } catch (error) {
    console.error('❌ Error updating AI settings:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update AI settings'
    });
  }
});

// Get AI token usage (mock data for now)
router.get('/ai/token-usage', async (req, res) => {
  try {
    console.log('📊 Getting AI token usage for user:', req.user?.email);
    
    // Mock data - in a real app, this would come from AI service logs
    const mockUsage = {
      totalTokens: Math.floor(Math.random() * 50000) + 10000,
      promptTokens: Math.floor(Math.random() * 25000) + 5000,
      completionTokens: Math.floor(Math.random() * 25000) + 5000,
      requestCount: Math.floor(Math.random() * 500) + 100
    };
    
    res.json({
      success: true,
      data: mockUsage
    });
  } catch (error) {
    console.error('❌ Error getting AI token usage:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get AI token usage'
    });
  }
});

// Get AI cost estimate (monthly calculation)
router.get('/ai/cost-estimate', async (req, res) => {
  try {
    console.log('💰 Getting AI cost estimate for user:', req.user?.email);
    
    // Get current month start and end dates
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    
    // Try to get actual usage data from ai_usage table if it exists
    let actualCost = {
      totalCost: 0,
      promptCost: 0,
      completionCost: 0,
      currency: 'USD'
    };
    
    try {
      // Check if ai_usage table exists and get current month usage
      const usageQuery = `
        SELECT 
          SUM(prompt_tokens) as total_prompt_tokens,
          SUM(completion_tokens) as total_completion_tokens,
          COUNT(*) as total_requests
        FROM ai_usage
        WHERE created_at >= $1 AND created_at < $2
      `;
      
      const usageResult = await pool.query(usageQuery, [currentMonthStart, nextMonthStart]);
      
      if (usageResult.rows.length > 0 && usageResult.rows[0].total_requests > 0) {
        const usage = usageResult.rows[0];
        const promptTokens = parseInt(usage.total_prompt_tokens) || 0;
        const completionTokens = parseInt(usage.total_completion_tokens) || 0;
        
        // Azure OpenAI pricing for GPT-4.1-nano (per 1K tokens)
        const promptPricePerK = 0.0001; // $0.10 per 1M tokens = $0.0001 per 1K tokens
        const completionPricePerK = 0.0004; // $0.40 per 1M tokens = $0.0004 per 1K tokens
        
        actualCost.promptCost = (promptTokens / 1000) * promptPricePerK;
        actualCost.completionCost = (completionTokens / 1000) * completionPricePerK;
        actualCost.totalCost = actualCost.promptCost + actualCost.completionCost;
        
        console.log('📊 Calculated costs from actual usage:', {
          promptTokens,
          completionTokens,
          promptCost: actualCost.promptCost,
          completionCost: actualCost.completionCost,
          totalCost: actualCost.totalCost
        });
      } else {
        console.log('ℹ️ No AI usage data found for current month, using zero costs');
      }
    } catch (tableError) {
      console.log('ℹ️ AI usage table not found, using zero costs:', tableError.message);
    }
    
    // Format costs to 2 decimal places
    actualCost.totalCost = actualCost.totalCost.toFixed(4);
    actualCost.promptCost = actualCost.promptCost.toFixed(4);
    actualCost.completionCost = actualCost.completionCost.toFixed(4);
    
    res.json({
      success: true,
      data: {
        ...actualCost,
        monthStart: currentMonthStart.toISOString(),
        monthEnd: nextMonthStart.toISOString(),
        isCurrentMonth: true
      }
    });
  } catch (error) {
    console.error('❌ Error getting AI cost estimate:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get AI cost estimate'
    });
  }
});

// Get AI daily usage (mock data for now)
router.get('/ai/daily-usage', async (req, res) => {
  try {
    console.log('📈 Getting AI daily usage for user:', req.user?.email);
    
    // Mock daily usage data for the last 30 days
    const mockDailyUsage = [];
    const today = new Date();
    
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      mockDailyUsage.push({
        date: date.toISOString().split('T')[0],
        tokens: Math.floor(Math.random() * 2000) + 500,
        requests: Math.floor(Math.random() * 50) + 10,
        cost: (Math.random() * 5 + 1).toFixed(2)
      });
    }
    
    res.json({
      success: true,
      data: mockDailyUsage
    });
  } catch (error) {
    console.error('❌ Error getting AI daily usage:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get AI daily usage'
    });
  }
});

// ============= ABOUT US CONTENT MANAGEMENT =============

// Get about us content
router.get('/about-content', async (req, res) => {
  try {
    console.log('📄 Getting about us content');
    
    // Create table if it doesn't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS about_content (
        id SERIAL PRIMARY KEY,
        content TEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW(),
        updated_by UUID REFERENCES directus_users(id)
      )
    `);
    
    const result = await pool.query(`
      SELECT content, updated_at, 
             u.first_name || ' ' || u.last_name as updated_by_name
      FROM about_content ac
      LEFT JOIN directus_users u ON ac.updated_by = u.id
      ORDER BY ac.updated_at DESC
      LIMIT 1
    `);
    
    if (result.rows.length === 0) {
      return res.json({
        success: true,
        content: null
      });
    }
    
    res.json({
      success: true,
      content: result.rows[0].content,
      lastUpdated: result.rows[0].updated_at,
      updatedBy: result.rows[0].updated_by_name
    });
  } catch (error) {
    console.error('❌ Error fetching about content:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch about content'
    });
  }
});

// Update about us content
router.put('/about-content', async (req, res) => {
  try {
    const { content } = req.body;
    
    console.log('📄 Updating about us content by user:', req.user?.email);
    
    if (!content || content.trim() === '') {
      return res.status(400).json({
        success: false,
        error: 'Content is required'
      });
    }
    
    // Create table if it doesn't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS about_content (
        id SERIAL PRIMARY KEY,
        content TEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW(),
        updated_by UUID REFERENCES directus_users(id)
      )
    `);
    
    // Check if content exists, update or insert
    const existingResult = await pool.query('SELECT id FROM about_content LIMIT 1');
    
    let result;
    if (existingResult.rows.length > 0) {
      // Update existing content
      result = await pool.query(`
        UPDATE about_content 
        SET content = $1, updated_at = NOW(), updated_by = $2
        WHERE id = $3
        RETURNING *
      `, [content.trim(), req.user.id, existingResult.rows[0].id]);
    } else {
      // Insert new content
      result = await pool.query(`
        INSERT INTO about_content (content, updated_by)
        VALUES ($1, $2)
        RETURNING *
      `, [content.trim(), req.user.id]);
    }
    
    console.log('✅ About content updated successfully');
    
    res.json({
      success: true,
      data: result.rows[0],
      message: 'About content updated successfully'
    });  } catch (error) {
    console.error('❌ Error updating about content:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update about content'
    });
  }
});

// ============= FORM FIELDS MANAGEMENT =============

// Get form fields for an entity
router.get('/form-fields/:entityType', async (req, res) => {
  try {
    const { entityType } = req.params;
    const { management } = req.query;
    
    console.log(`📋 Getting form fields for ${entityType} (management: ${management})`);
    
    let query = `
      SELECT 
        id,
        field_id,
        entity_type,
        label,
        field_type,
        required,
        editable,
        custom,
        options,
        display_order,
        is_active,
        created_at,
        updated_at
      FROM form_fields 
      WHERE entity_type = $1
    `;
    
    // If not in management mode, only return active fields
    if (!management) {
      query += ' AND is_active = true';
    }
    
    query += ' ORDER BY display_order ASC, label ASC';
    
    const result = await pool.query(query, [entityType]);
    
    console.log(`✅ Found ${result.rows.length} form fields for ${entityType}`);
    
    res.json({
      success: true,
      data: result.rows
    });

  } catch (error) {
    console.error('❌ Error getting form fields:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get form fields'
    });
  }
});

// Create new form field
router.post('/form-fields', async (req, res) => {
  try {    const { 
      entity_type, 
      field_id, 
      display_name, 
      field_type, 
      is_required, 
      field_options 
    } = req.body;
    
    console.log('📋 Creating new form field:', req.body);
    
    if (!entity_type || !field_id || !display_name) {
      return res.status(400).json({
        success: false,
        error: 'Entity type, field ID, and display name are required'
      });
    }
    
    // Check if field already exists
    const existingField = await pool.query(
      'SELECT id FROM form_fields WHERE entity_type = $1 AND field_id = $2',
      [entity_type, field_id]
    );
    
    if (existingField.rows.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'Field with this ID already exists for this entity'
      });
    }
    
    // Get next display order
    const orderResult = await pool.query(
      'SELECT COALESCE(MAX(display_order), 0) + 1 as next_order FROM form_fields WHERE entity_type = $1',
      [entity_type]
    );
    const nextOrder = orderResult.rows[0].next_order;
    
    const result = await pool.query(`
      INSERT INTO form_fields (
        entity_type, field_id, label, field_type, required, 
        editable, custom, options, display_order, is_active
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `, [
      entity_type,
      field_id,
      display_name,
      field_type || 'text',
      is_required || false,
      true, // editable
      true, // custom (user-created fields are custom)
      field_options || null,
      nextOrder,
      true // is_active
    ]);
    
    console.log('✅ Form field created successfully:', result.rows[0]);
    
    res.json({
      success: true,
      data: result.rows[0],
      message: 'Form field created successfully'
    });
    
  } catch (error) {
    console.error('❌ Error creating form field:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create form field'
    });
  }
});

// Update form field (including field_id editing)
router.put('/form-fields/:fieldId', async (req, res) => {
  try {
    const { fieldId } = req.params;
    const updates = req.body;
    
    console.log(`📋 Updating form field ${fieldId}:`, updates);
    
    // Get current field data
    const currentField = await pool.query(
      'SELECT * FROM form_fields WHERE id = $1',
      [fieldId]
    );
    
    if (currentField.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Form field not found'
      });
    }
    
    const field = currentField.rows[0];
      // Check if field_id is being updated
    if (updates.field_id && updates.field_id !== field.field_id) {
      // Validate that the new field_id doesn't already exist for this entity
      const existingField = await pool.query(
        'SELECT id FROM form_fields WHERE entity_type = $1 AND field_id = $2 AND id != $3',
        [field.entity_type, updates.field_id, fieldId]
      );
      
      if (existingField.rows.length > 0) {
        return res.status(409).json({
          success: false,
          error: 'Field with this ID already exists for this entity'
        });
      }
      
      console.log(`🔄 Allowing field_id change from ${field.field_id} to ${updates.field_id} (system fields now editable)`);
    }
    
    // Build update query dynamically based on provided fields
    const updateFields = [];
    const values = [];
    let paramIndex = 1;
    
    if (updates.field_id !== undefined) {
      updateFields.push(`field_id = $${paramIndex}`);
      values.push(updates.field_id);
      paramIndex++;
    }
    
    if (updates.label !== undefined) {
      updateFields.push(`label = $${paramIndex}`);
      values.push(updates.label);
      paramIndex++;
    }
    
    if (updates.field_type !== undefined) {
      updateFields.push(`field_type = $${paramIndex}`);
      values.push(updates.field_type);
      paramIndex++;
    }
    
    if (updates.required !== undefined) {
      updateFields.push(`required = $${paramIndex}`);
      values.push(updates.required);
      paramIndex++;
    }
    
    if (updates.is_active !== undefined) {
      updateFields.push(`is_active = $${paramIndex}`);
      values.push(updates.is_active);
      paramIndex++;
    }
    
    if (updates.options !== undefined) {
      updateFields.push(`options = $${paramIndex}`);
      values.push(updates.options);
      paramIndex++;
    }
    
    if (updates.display_order !== undefined) {
      updateFields.push(`display_order = $${paramIndex}`);
      values.push(updates.display_order);
      paramIndex++;
    }
    
    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No valid fields to update'
      });
    }
    
    // Add updated_at timestamp
    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    
    // Add field ID to values for WHERE clause
    values.push(fieldId);
    
    const updateQuery = `
      UPDATE form_fields 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    
    const result = await pool.query(updateQuery, values);
    
    console.log('✅ Form field updated successfully:', result.rows[0]);
    
    res.json({
      success: true,
      data: result.rows[0],
      message: 'Form field updated successfully'
    });
    
  } catch (error) {
    console.error('❌ Error updating form field:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update form field'
    });
  }
});

// Delete form field (only custom fields)
router.delete('/form-fields/:fieldId', async (req, res) => {
  try {
    const { fieldId } = req.params;
    
    console.log(`📋 Deleting form field ${fieldId}`);
    
    // Get field info first
    const fieldResult = await pool.query(
      'SELECT * FROM form_fields WHERE id = $1',
      [fieldId]
    );
    
    if (fieldResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Form field not found'
      });
    }
    
    const field = fieldResult.rows[0];
    
    // Only allow deletion of custom fields
    if (!field.custom) {
      return res.status(403).json({
        success: false,
        error: 'Cannot delete system fields'
      });
    }
    
    // Delete the field
    const deleteResult = await pool.query(
      'DELETE FROM form_fields WHERE id = $1 RETURNING *',
      [fieldId]
    );
    
    // Also delete any associated field values
    try {
      await pool.query(
        'DELETE FROM form_field_values WHERE field_id = $1',
        [field.field_id]
      );
    } catch (error) {
      console.warn('Warning: Could not delete field values (table may not exist):', error.message);
    }
    
    console.log('✅ Form field deleted successfully:', deleteResult.rows[0]);
    
    res.json({
      success: true,
      data: deleteResult.rows[0],
      message: 'Form field deleted successfully'
    });
    
  } catch (error) {
    console.error('❌ Error deleting form field:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete form field'
    });
  }
});

// ============= VOCABULARY MANAGEMENT =============

// Get all vocabulary requests
router.get('/vocabulary-requests', async (req, res) => {
  try {
    const { status = 'all', page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];

    if (status !== 'all') {
      whereClause = 'WHERE vr.status = $1';
      params.push(status);
    }

    const query = `
      SELECT 
        vr.*,
        du_requester.first_name || ' ' || du_requester.last_name as requester_name,
        du_requester.email as requester_email,
        du_reviewer.first_name || ' ' || du_reviewer.last_name as reviewer_name,
        i.name as requester_institution
      FROM vocabulary_requests vr
      LEFT JOIN directus_users du_requester ON vr.requested_by = du_requester.id
      LEFT JOIN directus_users du_reviewer ON vr.reviewed_by = du_reviewer.id
      LEFT JOIN __institution i ON du_requester.institution_id = i.id
      ${whereClause}
      ORDER BY vr.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    params.push(limit, offset);
    const result = await pool.query(query, params);

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM vocabulary_requests vr ${whereClause}`;
    const countParams = status !== 'all' ? [status] : [];
    const countResult = await pool.query(countQuery, countParams);

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        total: parseInt(countResult.rows[0].total),
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(countResult.rows[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching vocabulary requests:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch vocabulary requests' });
  }
});

// Approve vocabulary request
router.post('/vocabulary-requests/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const { review_notes } = req.body;
    const adminId = req.user.id;

    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Get the request details
      const requestResult = await client.query(`
        SELECT * FROM vocabulary_requests WHERE id = $1
      `, [id]);

      if (requestResult.rows.length === 0) {
        return res.status(404).json({ success: false, error: 'Request not found' });
      }

      const request = requestResult.rows[0];

      // Update request status
      await client.query(`
        UPDATE vocabulary_requests 
        SET status = 'approved', reviewed_by = $1, review_notes = $2, approved_at = NOW()
        WHERE id = $3
      `, [adminId, review_notes, id]);

      // Add the new vocabulary item
      const categoryResult = await client.query(`
        SELECT id FROM vocabulary_categories 
        WHERE category_name = $1 AND entity_type = $2
      `, [`${request.entity_type}_${request.request_type}s`, request.entity_type]);

      if (categoryResult.rows.length > 0) {
        await client.query(`
          INSERT INTO vocabulary_items (category_id, value, display_name, description, created_by)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (category_id, value) DO NOTHING
        `, [
          categoryResult.rows[0].id,
          request.requested_value.toLowerCase(),
          request.requested_value,
          request.description,
          adminId
        ]);
      }

      // Update notification
      await client.query(`
        UPDATE admin_notifications 
        SET status = 'read', read_at = NOW()
        WHERE related_entity_type = 'vocabulary_request' AND related_entity_id = $1
      `, [id]);

      await client.query('COMMIT');

      res.json({ success: true, message: 'Vocabulary request approved successfully' });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error approving vocabulary request:', error);
    res.status(500).json({ success: false, error: 'Failed to approve vocabulary request' });
  }
});

// Reject vocabulary request
router.post('/vocabulary-requests/:id/reject', async (req, res) => {
  try {
    const { id } = req.params;
    const { review_notes } = req.body;
    const adminId = req.user.id;

    await pool.query(`
      UPDATE vocabulary_requests 
      SET status = 'rejected', reviewed_by = $1, review_notes = $2
      WHERE id = $3
    `, [adminId, review_notes, id]);

    // Update notification
    await pool.query(`
      UPDATE admin_notifications 
      SET status = 'read', read_at = NOW()
      WHERE related_entity_type = 'vocabulary_request' AND related_entity_id = $1
    `, [id]);

    res.json({ success: true, message: 'Vocabulary request rejected' });
  } catch (error) {
    console.error('Error rejecting vocabulary request:', error);
    res.status(500).json({ success: false, error: 'Failed to reject vocabulary request' });
  }
});

// ============= NOTIFICATIONS MANAGEMENT =============

// Get admin notifications
router.get('/notifications', async (req, res) => {
  try {
    const { status = 'all', type = 'all', page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE (recipient_id IS NULL OR recipient_id = $1)';
    let params = [req.user.id];

    if (status !== 'all') {
      whereClause += ` AND status = $${params.length + 1}`;
      params.push(status);
    }

    if (type !== 'all') {
      whereClause += ` AND type = $${params.length + 1}`;
      params.push(type);
    }

    const query = `
      SELECT 
        an.*,
        du.first_name || ' ' || du.last_name as created_by_name,
        du.email as created_by_email
      FROM admin_notifications an
      LEFT JOIN directus_users du ON an.created_by = du.id
      ${whereClause}
      ORDER BY 
        CASE WHEN an.status = 'unread' THEN 0 ELSE 1 END,
        CASE an.priority 
          WHEN 'urgent' THEN 0 
          WHEN 'high' THEN 1 
          WHEN 'normal' THEN 2 
          WHEN 'low' THEN 3 
        END,
        an.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;

    params.push(limit, offset);
    const result = await pool.query(query, params);

    // Get counts by status
    const countsQuery = `
      SELECT 
        status,
        COUNT(*) as count
      FROM admin_notifications 
      WHERE (recipient_id IS NULL OR recipient_id = $1)
      GROUP BY status
    `;
    const countsResult = await pool.query(countsQuery, [req.user.id]);

    const statusCounts = countsResult.rows.reduce((acc, row) => {
      acc[row.status] = parseInt(row.count);
      return acc;
    }, { unread: 0, read: 0, dismissed: 0 });

    res.json({
      success: true,
      data: result.rows,
      counts: statusCounts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch notifications' });
  }
});

// Mark notification as read
router.post('/notifications/:id/read', async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query(`
      UPDATE admin_notifications 
      SET status = 'read', read_at = NOW()
      WHERE id = $1 AND (recipient_id IS NULL OR recipient_id = $2)
    `, [id, req.user.id]);

    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ success: false, error: 'Failed to mark notification as read' });
  }
});

// Mark all notifications as read
router.post('/notifications/mark-all-read', async (req, res) => {
  try {
    await pool.query(`
      UPDATE admin_notifications 
      SET status = 'read', read_at = NOW()
      WHERE status = 'unread' AND (recipient_id IS NULL OR recipient_id = $1)
    `, [req.user.id]);

    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ success: false, error: 'Failed to mark all notifications as read' });
  }
});

// ============= CONTENT APPROVAL MANAGEMENT =============

// Get content approval requests
router.get('/content-approvals', async (req, res) => {
  try {
    const { status = 'all', content_type = 'all', page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let params = [];

    const conditions = [];
    if (status !== 'all') {
      conditions.push(`car.status = $${params.length + 1}`);
      params.push(status);
    }

    if (content_type !== 'all') {
      conditions.push(`car.content_type = $${params.length + 1}`);
      params.push(content_type);
    }

    if (conditions.length > 0) {
      whereClause = 'WHERE ' + conditions.join(' AND ');
    }

    const query = `
      SELECT 
        car.*,
        du_submitter.first_name || ' ' || du_submitter.last_name as submitter_name,
        du_submitter.email as submitter_email,
        du_reviewer.first_name || ' ' || du_reviewer.last_name as reviewer_name,
        i.name as submitter_institution
      FROM content_approval_requests car
      LEFT JOIN directus_users du_submitter ON car.submitted_by = du_submitter.id
      LEFT JOIN directus_users du_reviewer ON car.reviewed_by = du_reviewer.id
      LEFT JOIN __institution i ON du_submitter.institution_id = i.id
      ${whereClause}
      ORDER BY car.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `;



    params.push(limit, offset);
    const result = await pool.query(query, params);

    // Get total count
    const countQuery = `SELECT COUNT(*) as total FROM content_approval_requests car ${whereClause}`;
    const countParams = status !== 'all' || content_type !== 'all' ? 
      params.slice(0, params.length - 2) : [];
    
    const countResult = await pool.query(countQuery, countParams);

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        total: parseInt(countResult.rows[0].total),
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(countResult.rows[0].total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching content approval requests:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch content approval requests' });
  }
});

// Approve content
router.post('/content-approvals/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const { review_notes } = req.body;
    const adminId = req.user.id;

    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Get the approval request
      const requestResult = await client.query(`
        SELECT * FROM content_approval_requests WHERE id = $1 FOR UPDATE
      `, [id]);

      if (requestResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ success: false, error: 'Approval request not found' });
      }

      const request = requestResult.rows[0];
      if (request.status !== 'pending') {
        await client.query('ROLLBACK');
        return res.status(409).json({ success: false, error: 'Approval request is no longer pending' });
      }
      const contentData = request.content_data;

      // Insert or update the actual content based on type
      let insertedId = request.content_id;
      if (request.content_type === 'person') {
        if (request.is_update && request.content_id) {
          // Update existing person
          const updated = await client.query(`
            UPDATE __person SET
              first_name = $1, last_name = $2, birth_year = $3, death_year = $4,
              birth_place = $5, biography = $6, image_url = $7, updated_at = NOW()
            WHERE id = $8
          `, [
            contentData.first_name, contentData.last_name, contentData.birth_year,
            contentData.death_year, contentData.birth_place, contentData.biography,
            contentData.image_url, request.content_id
          ]);
          if (updated.rowCount === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ success: false, error: 'Person not found' });
          }
        } else {
          // Insert new person
          const insertResult = await client.query(`
            INSERT INTO __person (first_name, last_name, birth_year, death_year, birth_place, biography, image_url)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id
          `, [
            contentData.first_name, contentData.last_name, contentData.birth_year,
            contentData.death_year, contentData.birth_place, contentData.biography,
            contentData.image_url
          ]);
          insertedId = insertResult.rows[0].id;
        }
      } else if (catalogApprovalWriters.has(request.content_type)) {
        const writer = catalogApprovalWriters.get(request.content_type);
        const { status, body } = request.is_update
          ? await writer.update(client, request.content_id, contentData)
          : await writer.create(client, contentData, request.submitted_by);
        if (!body.success) {
          await client.query('ROLLBACK');
          return res.status(status).json(body);
        }
        insertedId = body.data.id;
      } else {
        await client.query('ROLLBACK');
        return res.status(501).json({ success: false, error: 'Approval is not implemented for this content type' });
      }

      // Update approval request status
      await client.query(`
        UPDATE content_approval_requests 
        SET status = 'approved', reviewed_by = $1, review_notes = $2, approved_at = NOW()
        WHERE id = $3
      `, [adminId, review_notes, id]);

      // Update notification
      await client.query(`
        UPDATE admin_notifications 
        SET status = 'read', read_at = NOW()
        WHERE related_entity_type = 'content_approval_request' AND related_entity_id = $1
      `, [id]);

      await client.query('COMMIT');

      res.json({ 
        success: true, 
        message: 'Content approved successfully',
        content_id: insertedId
      });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Error approving content:', error);
    res.status(500).json({ success: false, error: 'Failed to approve content' });
  }
});

// Reject content approval
router.post('/content-approvals/:id/reject', async (req, res) => {
  try {
    const { id } = req.params;
    const { review_notes } = req.body;
    const adminId = req.user.id;

    const result = await pool.query(`
      WITH rejected AS (
        UPDATE content_approval_requests
        SET status = 'rejected', reviewed_by = $1, review_notes = $2
        WHERE id = $3 AND status = 'pending'
        RETURNING id
      ), notification AS (
        UPDATE admin_notifications
        SET status = 'read', read_at = NOW()
        WHERE related_entity_type = 'content_approval_request'
          AND related_entity_id IN (SELECT id FROM rejected)
      )
      SELECT id FROM rejected
    `, [adminId, review_notes, id]);

    if (result.rowCount === 0) {
      return res.status(409).json({ success: false, error: 'Approval request not found or no longer pending' });
    }

    res.json({ success: true, message: 'Content rejected' });
  } catch (error) {
    console.error('Error rejecting content:', error);
    res.status(500).json({ success: false, error: 'Failed to reject content' });
  }
});

module.exports = router;
