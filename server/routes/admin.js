const express = require('express');
const pool = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Apply authentication middleware to all admin routes
router.use(authenticateToken);
router.use(requireAdmin);

// ============= DATABASE VISUALIZATION =============

// Get database schema and tables info
router.get('/database/schema', async (req, res) => {
  try {
    console.log('🗄️ Database schema requested by user:', req.user?.email);
    
    // Get all tables in the REDACTED schema
    const tablesQuery = `
      SELECT 
        table_name,
        table_type,
        is_insertable_into,
        is_typed
      FROM information_schema.tables 
      WHERE table_schema = 'REDACTED'
      ORDER BY table_name;
    `;
    
    const tablesResult = await pool.query(tablesQuery);
    
    // Get columns for each table
    const columnsQuery = `
      SELECT 
        table_name,
        column_name,
        data_type,
        is_nullable,
        column_default,
        character_maximum_length,
        numeric_precision,
        numeric_scale,
        ordinal_position
      FROM information_schema.columns 
      WHERE table_schema = 'REDACTED'
      ORDER BY table_name, ordinal_position;
    `;
    
    const columnsResult = await pool.query(columnsQuery);
    
    // Get foreign key constraints
    const foreignKeysQuery = `
      SELECT 
        tc.table_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name,
        tc.constraint_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'REDACTED';
    `;
    
    const foreignKeysResult = await pool.query(foreignKeysQuery);
    
    // Get primary keys
    const primaryKeysQuery = `
      SELECT 
        tc.table_name,
        kcu.column_name,
        tc.constraint_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      WHERE tc.constraint_type = 'PRIMARY KEY'
        AND tc.table_schema = 'REDACTED';
    `;
    
    const primaryKeysResult = await pool.query(primaryKeysQuery);
    
    // Get table row counts
    const rowCountsPromises = tablesResult.rows.map(async (table) => {
      try {
        const countResult = await pool.query(`SELECT COUNT(*) FROM ${table.table_name}`);
        return {
          table_name: table.table_name,
          row_count: parseInt(countResult.rows[0].count)
        };
      } catch (error) {
        return {
          table_name: table.table_name,
          row_count: 0,
          error: error.message
        };
      }
    });
    
    const rowCounts = await Promise.all(rowCountsPromises);
    
    // Organize the data
    const schema = {
      tables: tablesResult.rows,
      columns: columnsResult.rows,
      foreignKeys: foreignKeysResult.rows,
      primaryKeys: primaryKeysResult.rows,
      rowCounts: rowCounts
    };
    
    res.json({
      success: true,
      data: schema
    });
    
  } catch (error) {
    console.error('❌ Error fetching database schema:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get table data with pagination
router.get('/database/table/:tableName', async (req, res) => {
  try {
    const { tableName } = req.params;
    const { page = 1, limit = 50 } = req.query;
    
    console.log(`📋 Table data requested for ${tableName} by user:`, req.user?.email);
    
    // Validate table name exists in our schema
    const tableExistsQuery = `
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'REDACTED' AND table_name = $1;
    `;
    
    const tableExistsResult = await pool.query(tableExistsQuery, [tableName]);
    
    if (tableExistsResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Table not found'
      });
    }
    
    const offset = (page - 1) * limit;
    
    // Get table data
    const dataQuery = `SELECT * FROM ${tableName} LIMIT $1 OFFSET $2`;
    const dataResult = await pool.query(dataQuery, [limit, offset]);
    
    // Get total count
    const countQuery = `SELECT COUNT(*) FROM ${tableName}`;
    const countResult = await pool.query(countQuery);
    const total = parseInt(countResult.rows[0].count);
    
    res.json({
      success: true,
      data: {
        tableName,
        rows: dataResult.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
    
  } catch (error) {
    console.error('❌ Error fetching table data:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get form fields mapping and correlations
router.get('/database/form-fields', async (req, res) => {
  try {
    console.log('🔗 Form fields mapping requested by user:', req.user?.email);
    
    // Get form fields configuration from database
    const formFieldsQuery = `
      SELECT 
        ff.*,
        i.name as institution_name
      FROM __form_fields ff
      LEFT JOIN __institution i ON ff.institution_id = i.id
      ORDER BY ff.institution_id, ff.field_order;
    `;
    
    const formFieldsResult = await pool.query(formFieldsQuery);
    
    // Get institution types to understand the base structure
    const institutionTypesQuery = `
      SELECT DISTINCT type_name, COUNT(*) as count
      FROM __institution
      GROUP BY type_name
      ORDER BY count DESC;
    `;
    
    const institutionTypesResult = await pool.query(institutionTypesQuery);
    
    // Get sample data correlations
    const correlationsQuery = `
      SELECT 
        'production' as table_type,
        COUNT(*) as total_count,
        COUNT(CASE WHEN institution_id IS NOT NULL THEN 1 END) as with_institution,
        COUNT(CASE WHEN work_id IS NOT NULL THEN 1 END) as with_work,
        COUNT(CASE WHEN genre_id IS NOT NULL THEN 1 END) as with_genre,
        COUNT(CASE WHEN type_id IS NOT NULL THEN 1 END) as with_type
      FROM __production
      UNION ALL
      SELECT 
        'person' as table_type,
        COUNT(*) as total_count,
        COUNT(CASE WHEN country_id IS NOT NULL THEN 1 END) as with_country,
        COUNT(CASE WHEN birth_year IS NOT NULL THEN 1 END) as with_birth_year,
        COUNT(CASE WHEN death_year IS NOT NULL THEN 1 END) as with_death_year,
        COUNT(CASE WHEN image_url IS NOT NULL THEN 1 END) as with_image
      FROM __person
      UNION ALL
      SELECT 
        'work' as table_type,
        COUNT(*) as total_count,
        COUNT(CASE WHEN category_id IS NOT NULL THEN 1 END) as with_category,
        COUNT(CASE WHEN genre IS NOT NULL THEN 1 END) as with_genre,
        COUNT(CASE WHEN year_written IS NOT NULL THEN 1 END) as with_year,
        COUNT(CASE WHEN description IS NOT NULL THEN 1 END) as with_description
      FROM __work;
    `;
    
    const correlationsResult = await pool.query(correlationsQuery);
    
    res.json({
      success: true,
      data: {
        formFields: formFieldsResult.rows,
        institutionTypes: institutionTypesResult.rows,
        correlations: correlationsResult.rows
      }
    });
    
  } catch (error) {
    console.error('❌ Error fetching form fields mapping:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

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
        (SELECT COUNT(*) FROM directus_users WHERE role = (SELECT id FROM directus_roles WHERE name = 'Moderator')) as moderator_users,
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
          moderators: parseInt(stats.moderator_users)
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

// Create new moderator
router.post('/users/moderator', async (req, res) => {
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

    // Get moderator role ID
    const roleResult = await pool.query(
      'SELECT id FROM directus_roles WHERE name = $1',
      ['Moderator']
    );

    if (roleResult.rows.length === 0) {
      return res.status(500).json({ 
        success: false, 
        error: 'Moderator role not found' 
      });
    }    const moderatorRoleId = roleResult.rows[0].id;
    const status = auto_approve ? 'active' : 'pending';

    // Create the user
    const userResult = await pool.query(`
      INSERT INTO directus_users 
      (id, email, first_name, last_name, role, institution_id, status)
      VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [email, first_name, last_name, moderatorRoleId, institution_id, status]);

    res.json({
      success: true,
      data: userResult.rows[0],
      message: auto_approve ? 'Moderator created and approved' : 'Moderator created, pending approval'
    });
  } catch (error) {
    console.error('Error creating moderator:', error);
    res.status(500).json({ success: false, error: 'Failed to create moderator' });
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

// Fix institution assignment for moderators
router.post('/fix-moderator-institution/:userId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { userId } = req.params;
    const { institution_id } = req.body;
    
    console.log('🔧 Fixing institution for user:', userId);
    console.log('🏛️ Setting institution to:', institution_id);
    
    // Verify user exists and is a moderator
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
    console.error('❌ Error fixing moderator institution:', error);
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

    if (format === 'csv') {      // Convert to CSV format      const csvHeaders = 'Name,Type,City,County,Phone,Email,Website,Persons,Productions,Works\\n';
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
    console.log('🤖 Getting AI settings...');
      // Get AI settings from database (create table if it doesn't exist)
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS ai_settings (
        id SERIAL PRIMARY KEY,
        enabled BOOLEAN DEFAULT true,
        max_tokens INTEGER DEFAULT 1500,
        temperature DECIMAL(3,2) DEFAULT 0.7,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;
    
    await pool.query(createTableQuery);
    
    // Get current settings or create default
    let settingsResult = await pool.query('SELECT * FROM ai_settings ORDER BY id DESC LIMIT 1');
      if (settingsResult.rows.length === 0) {
      // Create default settings
      await pool.query(`
        INSERT INTO ai_settings (enabled, max_tokens, temperature)
        VALUES (true, 1500, 0.7)
      `);
      settingsResult = await pool.query('SELECT * FROM ai_settings ORDER BY id DESC LIMIT 1');
    }
      const settings = settingsResult.rows[0];
    const config = require('../config');
    
    res.json({
      success: true,
      data: {
        enabled: settings.enabled,
        maxTokens: settings.max_tokens,
        temperature: parseFloat(settings.temperature),
        // Add environment configuration info
        environmentModel: config.AZURE_OPENAI_DEPLOYMENT
      }
    });
  } catch (error) {
    console.error('Error getting AI settings:', error);
    res.status(500).json({ success: false, error: 'Failed to get AI settings' });
  }
});

// Update AI settings
router.put('/ai/settings', async (req, res) => {
  try {
    const { enabled, maxTokens, temperature } = req.body;
    
    console.log('🤖 Updating AI settings:', { enabled, maxTokens, temperature });
    
    // Update AI settings
    await pool.query(`
      UPDATE ai_settings 
      SET enabled = $1, max_tokens = $2, temperature = $3, updated_at = CURRENT_TIMESTAMP
      WHERE id = (SELECT id FROM ai_settings ORDER BY id DESC LIMIT 1)
    `, [enabled, maxTokens, temperature]);
    
    res.json({
      success: true,
      message: 'AI settings updated successfully'
    });
  } catch (error) {
    console.error('Error updating AI settings:', error);
    res.status(500).json({ success: false, error: 'Failed to update AI settings' });
  }
});

// Get AI token usage
router.get('/ai/token-usage', async (req, res) => {
  try {
    console.log('📊 Getting AI token usage...');
    
    // Create AI usage table if it doesn't exist
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS ai_usage (
        id SERIAL PRIMARY KEY,
        user_id UUID REFERENCES directus_users(id),
        model VARCHAR(50),
        prompt_tokens INTEGER,
        completion_tokens INTEGER,
        total_tokens INTEGER,
        request_type VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;
    
    await pool.query(createTableQuery);
    
    // Get current month usage
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format
    
    const usageQuery = `
      SELECT 
        COUNT(*) as request_count,
        SUM(prompt_tokens) as prompt_tokens,
        SUM(completion_tokens) as completion_tokens,
        SUM(total_tokens) as total_tokens
      FROM ai_usage
      WHERE created_at >= $1::date
      AND created_at < ($1::date + interval '1 month')
    `;
    
    const usageResult = await pool.query(usageQuery, [currentMonth + '-01']);
    const usage = usageResult.rows[0];
    
    res.json({
      success: true,
      data: {
        requestCount: parseInt(usage.request_count) || 0,
        promptTokens: parseInt(usage.prompt_tokens) || 0,
        completionTokens: parseInt(usage.completion_tokens) || 0,
        totalTokens: parseInt(usage.total_tokens) || 0
      }
    });
  } catch (error) {
    console.error('Error getting AI token usage:', error);
    res.status(500).json({ success: false, error: 'Failed to get AI token usage' });
  }
});

// Get AI cost estimate
router.get('/ai/cost-estimate', async (req, res) => {
  try {
    console.log('💰 Getting AI cost estimate...');
    
    // Get current month usage
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format
    
    const usageQuery = `
      SELECT 
        model,
        SUM(prompt_tokens) as prompt_tokens,
        SUM(completion_tokens) as completion_tokens,
        SUM(total_tokens) as total_tokens
      FROM ai_usage
      WHERE created_at >= $1::date
      AND created_at < ($1::date + interval '1 month')
      GROUP BY model
    `;
    
    const usageResult = await pool.query(usageQuery, [currentMonth + '-01']);
      // Azure OpenAI pricing (per 1K tokens) - updated with correct GPT-4.1-nano prices
    const pricing = {
      'gpt-4': { prompt: 0.03, completion: 0.06 },
      'gpt-4o': { prompt: 0.005, completion: 0.015 },
      'gpt-4o-mini': { prompt: 0.00015, completion: 0.0006 },
      'gpt-4.1-nano': { prompt: 0.0001, completion: 0.0004 }, // Input: $0.10/1M tokens = $0.0001/1K, Output: $0.40/1M tokens = $0.0004/1K
      'gpt-3.5-turbo': { prompt: 0.0015, completion: 0.002 }
    };
    
    let totalPromptCost = 0;
    let totalCompletionCost = 0;
      for (const row of usageResult.rows) {
      const modelPricing = pricing[row.model] || pricing['gpt-4.1-nano']; // Use GPT-4.1-nano as fallback
      const promptTokens = parseInt(row.prompt_tokens) || 0;
      const completionTokens = parseInt(row.completion_tokens) || 0;
      
      totalPromptCost += (promptTokens / 1000) * modelPricing.prompt;
      totalCompletionCost += (completionTokens / 1000) * modelPricing.completion;
    }
    
    const totalCost = totalPromptCost + totalCompletionCost;
    
    res.json({
      success: true,
      data: {
        totalCost,
        promptCost: totalPromptCost,
        completionCost: totalCompletionCost,
        currency: 'USD'
      }
    });
  } catch (error) {
    console.error('Error getting AI cost estimate:', error);
    res.status(500).json({ success: false, error: 'Failed to get AI cost estimate' });
  }
});

// Get AI daily usage data for chart
router.get('/ai/daily-usage', async (req, res) => {
  try {
    console.log('📊 Getting AI daily usage data...');
    
    // Get last 30 days of usage
    const dailyUsageQuery = `
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as request_count,
        SUM(prompt_tokens) as prompt_tokens,
        SUM(completion_tokens) as completion_tokens,
        SUM(total_tokens) as total_tokens
      FROM ai_usage
      WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `;
    
    const result = await pool.query(dailyUsageQuery);
    
    // Create array of last 30 days (including days with no usage)
    const dailyData = [];
    const today = new Date();
    
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayUsage = result.rows.find(row => row.date === dateStr);
      
      dailyData.push({
        date: dateStr,
        day: date.toLocaleDateString('ro-RO', { weekday: 'short' }),
        requestCount: dayUsage ? parseInt(dayUsage.request_count) : 0,
        promptTokens: dayUsage ? parseInt(dayUsage.prompt_tokens) : 0,
        completionTokens: dayUsage ? parseInt(dayUsage.completion_tokens) : 0,
        totalTokens: dayUsage ? parseInt(dayUsage.total_tokens) : 0
      });
    }
    
    res.json({
      success: true,
      data: dailyData
    });
  } catch (error) {
    console.error('Error getting AI daily usage:', error);
    res.status(500).json({ success: false, error: 'Failed to get AI daily usage' });
  }
});

// Test endpoint to check current AI status (for debugging)
router.get('/ai/status', async (req, res) => {
  try {
    console.log('🔍 Debug: Checking AI status...');
    
    const result = await pool.query(`
      SELECT enabled, model, max_tokens, temperature, updated_at
      FROM ai_settings 
      ORDER BY updated_at DESC 
      LIMIT 1
    `);
    
    const settings = result.rows[0] || { enabled: true, model: 'gpt-4o-mini', max_tokens: 1500, temperature: 0.7 };
    
    console.log('🔍 Debug: Current AI settings:', settings);
    
    res.json({
      success: true,
      data: {
        enabled: settings.enabled,
        model: settings.model,
        maxTokens: settings.max_tokens || settings.maxTokens,
        temperature: parseFloat(settings.temperature),
        lastUpdated: settings.updated_at
      }
    });
  } catch (error) {
    console.error('Error checking AI status:', error);
    res.status(500).json({ success: false, error: 'Failed to check AI status' });
  }
});

// ===== DYNAMIC FORM FIELDS MANAGEMENT =====

// Get all form fields for a specific entity type
router.get('/form-fields/:entityType', async (req, res) => {
  try {
    const { entityType } = req.params;
    const { management } = req.query;
    console.log(`📝 Getting form fields for entity: ${entityType}, management: ${management}`);    let query;
    if (management === 'true') {
      // Pentru gestionare, returnează TOATE câmpurile personalizate (active și inactive)
      query = `
        SELECT 
          id, field_id, label, field_type, required, editable, 
          custom, options, display_order, is_active,
          created_at, updated_at
        FROM form_fields 
        WHERE entity_type = $1
        ORDER BY display_order ASC, created_at ASC
      `;
    } else {
      // Pentru formulare, returnează doar câmpurile active și personalizate
      query = `
        SELECT 
          id, field_id, label, field_type, required, editable, 
          custom, options, display_order, is_active,
          created_at, updated_at
        FROM form_fields 
        WHERE entity_type = $1 AND is_active = true AND custom = true
        ORDER BY display_order ASC, created_at ASC
      `;
    }

    const result = await pool.query(query, [entityType]);
    
    console.log(`✅ Found ${result.rows.length} form fields for ${entityType}`);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching form fields:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch form fields'
    });
  }
});

// Create a new form field
router.post('/form-fields', async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const {
      entity_type,
      field_id,
      label,
      field_type,
      required,
      options
    } = req.body;
    
    // Check if field_id already exists for this entity type
    const existingField = await client.query(
      'SELECT id FROM form_fields WHERE entity_type = $1 AND field_id = $2',
      [entity_type, field_id]
    );
    
    if (existingField.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        error: 'Field ID already exists for this entity type'
      });
    }
    
    // Get the max display_order for this entity type
    const maxOrderResult = await client.query(
      'SELECT COALESCE(MAX(display_order), 0) as max_order FROM form_fields WHERE entity_type = $1',
      [entity_type]
    );
    
    const newOrder = maxOrderResult.rows[0].max_order + 10;
    
    // Insert the new field
    const insertQuery = `
      INSERT INTO form_fields (
        entity_type, field_id, label, field_type, required, 
        is_active, display_order, custom, editable, options
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;
    
    const values = [
      entity_type,
      field_id,
      label,
      field_type,
      required || false,
      true, // is_active
      newOrder,
      true, // custom
      true, // editable
      options ? JSON.stringify(options) : null
    ];
    
    const result = await client.query(insertQuery, values);
    
    await client.query('COMMIT');
    
    console.log(`✅ Created new form field: ${field_id} for ${entity_type}`);
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating form field:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create form field'
    });
  } finally {
    client.release();
  }
});

// Update form field (toggle active/inactive) - SOFT DELETE ONLY
router.put('/form-fields/:fieldId', async (req, res) => {
  try {
    const { fieldId } = req.params;
    const { is_active } = req.body;
    
    // Only allow toggling is_active status - NO HARD DELETE
    const result = await pool.query(
      'UPDATE form_fields SET is_active = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [is_active, fieldId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Field not found'
      });
    }
    
    const action = is_active ? 'activated' : 'deactivated';
    console.log(`✅ Form field ${fieldId} ${action}`);
    
    res.json({
      success: true,
      data: result.rows[0],
      message: `Field ${action} successfully`
    });
  } catch (error) {
    console.error('Error updating form field:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update form field'
    });
  }
});

// DELETE endpoint - ONLY for complete removal (optional, for admin use)
router.delete('/form-fields/:fieldId', async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { fieldId } = req.params;
    
    // First, delete any field values associated with this field
    await client.query(
      'DELETE FROM form_field_values WHERE field_id = $1',
      [fieldId]
    );
    
    // Then delete the field definition
    const result = await client.query(
      'DELETE FROM form_fields WHERE id = $1 RETURNING *',
      [fieldId]
    );
    
    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        error: 'Field not found'
      });
    }
    
    await client.query('COMMIT');
    
    console.log(`🗑️ Form field ${fieldId} permanently deleted`);
    
    res.json({
      success: true,
      message: 'Field permanently deleted',
      data: result.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error deleting form field:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete form field'
    });
  } finally {
    client.release();
  }
});

// Save field values for an entity
router.post('/form-fields/values/:entityType/:entityId', authenticateToken, async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { entityType, entityId } = req.params;
    const { values } = req.body;
    
    // Delete existing values for this entity
    await client.query(
      'DELETE FROM form_field_values WHERE entity_type = $1 AND entity_id = $2',
      [entityType, entityId]
    );
    
    // Insert new values
    if (values && Object.keys(values).length > 0) {
      for (const [fieldId, fieldValue] of Object.entries(values)) {
        if (fieldValue !== null && fieldValue !== '') {
          // Get the actual field database ID from field_id string
          const fieldResult = await client.query(
            'SELECT id FROM form_fields WHERE entity_type = $1 AND field_id = $2',
            [entityType, fieldId]
          );
          
          if (fieldResult.rows.length > 0) {
            await client.query(
              'INSERT INTO form_field_values (entity_type, entity_id, field_id, field_value) VALUES ($1, $2, $3, $4)',
              [entityType, entityId, fieldResult.rows[0].id, fieldValue]
            );
          }
        }
      }
    }
    
    await client.query('COMMIT');
    
    console.log(`✅ Saved form field values for ${entityType} ${entityId}`);
    
    res.json({
      success: true,
      message: 'Field values saved successfully'
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error saving field values:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to save field values'
    });
  } finally {
    client.release();
  }
});

// Get field values for an entity
router.get('/form-fields/values/:entityType/:entityId', authenticateToken, async (req, res) => {
  try {
    const { entityType, entityId } = req.params;
    
    const query = `
      SELECT 
        ff.field_id,
        ffv.field_value,
        ff.label,
        ff.field_type
      FROM form_field_values ffv
      JOIN form_fields ff ON ff.id = ffv.field_id
      WHERE ffv.entity_type = $1 AND ffv.entity_id = $2 AND ff.is_active = true
    `;
    
    const result = await pool.query(query, [entityType, entityId]);
    
    // Convert to object format
    const values = {};
    result.rows.forEach(row => {
      values[row.field_id] = row.field_value;
    });
    
    res.json({
      success: true,
      values
    });
  } catch (error) {
    console.error('Error fetching field values:', error);
  res.status(500).json({
      success: false,
      error: 'Failed to fetch field values'
    });
  }
});

// ============= BLOG MANAGEMENT =============

// Get all blog categories
router.get('/blog/categories', async (req, res) => {
  try {
    console.log('📝 Fetching blog categories');
    
    const result = await pool.query(`
      SELECT id, name, slug, description, color, 
             created_at, updated_at
      FROM blog_categories 
      ORDER BY name ASC
    `);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Error fetching blog categories:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch blog categories'
    });
  }
});

// Create blog category
router.post('/blog/categories', async (req, res) => {
  try {
    const { name, description, color } = req.body;
    
    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Category name is required'
      });
    }
    
    // Generate slug from name
    const slug = name.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    
    const result = await pool.query(`
      INSERT INTO blog_categories (name, slug, description, color)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [name, slug, description, color || '#3B82F6']);
    
    console.log('✅ Blog category created:', result.rows[0]);
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Error creating blog category:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create blog category'
    });
  }
});

// Get all blog posts with pagination
router.get('/blog/posts', async (req, res) => {
  try {
    console.log('📝 Fetching admin blog posts with query:', req.query);
    
    const { page = 1, limit = 10, status, category_id, search } = req.query;
    const offset = (page - 1) * limit;
    
    let whereClause = '1=1';
    const params = [];
    let paramCount = 0;
      if (status && status !== 'all') {
      paramCount++;
      whereClause += ` AND bp.status = $${paramCount}`;
      params.push(status);
    }
    
    if (category_id && category_id !== 'all') {
      paramCount++;
      whereClause += ` AND bp.category_id = $${paramCount}`;
      params.push(category_id);
    }
    
    if (search) {
      paramCount++;
      whereClause += ` AND (bp.title ILIKE $${paramCount} OR bp.content ILIKE $${paramCount})`;
      params.push(`%${search}%`);
    }
    
    console.log('📝 WhereClause:', whereClause);
    console.log('📝 Params before pagination:', params);
    
    // Add pagination params
    params.push(limit, offset);
      const result = await pool.query(`
      SELECT bp.id, bp.title, bp.slug, bp.excerpt, bp.status, 
             bp.is_featured, bp.view_count, bp.published_at, 
             bp.created_at, bp.updated_at, bp.tags,
             bc.name as category_name, bc.color as category_color,
             u.first_name || ' ' || u.last_name as author_name
      FROM blog_posts bp
      LEFT JOIN blog_categories bc ON bp.category_id = bc.id
      LEFT JOIN directus_users u ON bp.author_id::text = u.id::text
      WHERE ${whereClause}
      ORDER BY bp.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}    `, params);
    
    console.log('✅ Admin blog posts query result:', result.rows.length, 'rows');
    result.rows.forEach(post => {
      console.log(`- ${post.title} (${post.status}) by ${post.author_name || 'Unknown'}`);
    });
    
    // Get total count
    const countResult = await pool.query(`
      SELECT COUNT(*) as total
      FROM blog_posts bp
      WHERE ${whereClause}
    `, params.slice(0, paramCount));
    
    console.log('📊 Total count:', countResult.rows[0].total);
    
    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].total),
        pages: Math.ceil(countResult.rows[0].total / limit)
      }
    });
  } catch (error) {
    console.error('❌ Error fetching blog posts:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch blog posts'
    });
  }
});

// Get single blog post
router.get('/blog/posts/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      SELECT bp.*, 
             bc.name as category_name, bc.color as category_color,
             u.first_name || ' ' || u.last_name as author_name,
             u.email as author_email      FROM blog_posts bp
      LEFT JOIN blog_categories bc ON bp.category_id = bc.id
      LEFT JOIN directus_users u ON bp.author_id = u.id
      WHERE bp.id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Blog post not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Error fetching blog post:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch blog post'
    });
  }
});

// Create blog post
router.post('/blog/posts', async (req, res) => {
  try {
    const { 
      title, content, excerpt, category_id, featured_image, 
      status = 'draft', is_featured = false, tags = []
    } = req.body;
    
    if (!title || !content) {
      return res.status(400).json({
        success: false,
        error: 'Title and content are required'
      });
    }
    
    // Generate slug from title
    const slug = title.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    
    const author_id = req.user.id;
    const published_at = status === 'published' ? new Date() : null;
    
    // Convert empty string to null for category_id
    const cleanCategoryId = category_id && category_id !== '' ? category_id : null;    
    const result = await pool.query(`
      INSERT INTO blog_posts (
        title, slug, content, excerpt, category_id, featured_image,
        author_id, status, is_featured, published_at, tags
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *
    `, [
      title, slug, content, excerpt, cleanCategoryId, featured_image,
      author_id, status, is_featured, published_at, tags
    ]);
    
    console.log('✅ Blog post created:', result.rows[0]);
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Error creating blog post:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create blog post'
    });
  }
});

// Update blog post
router.put('/blog/posts/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      title, content, excerpt, category_id, featured_image,
      status, is_featured, tags
    } = req.body;
    
    // Check if post exists
    const existingPost = await pool.query('SELECT * FROM blog_posts WHERE id = $1', [id]);
    if (existingPost.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Blog post not found'
      });
    }
    
    // Generate new slug if title changed
    let slug = existingPost.rows[0].slug;
    if (title && title !== existingPost.rows[0].title) {
      slug = title.toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    }
      // Set published_at if status is changing to published
    let published_at = existingPost.rows[0].published_at;
    if (status === 'published' && existingPost.rows[0].status !== 'published') {
      published_at = new Date();
    }
    
    // Convert empty string to null for category_id
    const cleanCategoryId = category_id && category_id !== '' ? category_id : null;
    
    const result = await pool.query(`
      UPDATE blog_posts SET
        title = COALESCE($1, title),
        slug = COALESCE($2, slug),
        content = COALESCE($3, content),
        excerpt = COALESCE($4, excerpt),
        category_id = COALESCE($5, category_id),
        featured_image = COALESCE($6, featured_image),
        status = COALESCE($7, status),
        is_featured = COALESCE($8, is_featured),
        published_at = COALESCE($9, published_at),
        tags = COALESCE($10, tags),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $11
      RETURNING *
    `, [
      title, slug, content, excerpt, cleanCategoryId, featured_image,
      status, is_featured, published_at, tags, id
    ]);
    
    console.log('✅ Blog post updated:', result.rows[0]);
    
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Error updating blog post:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update blog post'
    });
  }
});

// Delete blog post
router.delete('/blog/posts/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query('DELETE FROM blog_posts WHERE id = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Blog post not found'
      });
    }
    
    console.log('✅ Blog post deleted:', result.rows[0]);
    
    res.json({
      success: true,
      message: 'Blog post deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error deleting blog post:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete blog post'
    });  }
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
        updated_at = CURRENT_TIMESTAMP,
        updated_by = $4
      WHERE id = (SELECT id FROM ai_settings ORDER BY id DESC LIMIT 1)
    `;
    
    await pool.query(updateQuery, [
      enabled,
      maxTokens || 1500,
      temperature || 0.7,
      req.user.id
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

// Get AI cost estimate (mock data for now)
router.get('/ai/cost-estimate', async (req, res) => {
  try {
    console.log('💰 Getting AI cost estimate for user:', req.user?.email);
    
    // Mock cost calculation
    const mockCost = {
      totalCost: (Math.random() * 50 + 10).toFixed(2),
      promptCost: (Math.random() * 25 + 5).toFixed(2),
      completionCost: (Math.random() * 25 + 5).toFixed(2),
      currency: 'USD'
    };
    
    res.json({
      success: true,
      data: mockCost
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

module.exports = router;
