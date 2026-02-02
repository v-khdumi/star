const express = require('express');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Middleware to check if user is a editor
const requireeditor = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    // Check if user has editor, moderator or admin role
    if (req.user.role !== 'editor' && 
        req.user.role !== 'Editor' && 
        req.user.role !== 'Moderator' && 
        req.user.role !== 'moderator' && 
        req.user.role !== 'Administrator' && 
        req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'editor, moderator or admin access required' });
    }

    next();
  } catch (error) {
    console.error('Error in editor middleware:', error);
    res.status(500).json({ success: false, error: 'Authorization check failed' });
  }
};

// Apply authentication and editor middleware to all routes
router.use(authenticateToken);
router.use(requireeditor);

// ============= editor DASHBOARD =============

// Get editor dashboard statistics
router.get('/dashboard/stats', async (req, res) => {
  try {
    console.log('📊 editor dashboard stats requested by user:', req.user?.email);
    
    const institutionId = req.user.institution_id;
    
    if (!institutionId) {
      return res.status(400).json({ 
        success: false, 
        error: 'No institution assigned to editor' 
      });
    }    const statsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM __production WHERE institution_id = $1) as productions_count,
        (SELECT COUNT(DISTINCT p.id) 
         FROM __person p 
         JOIN __cast c ON p.id = c.performer_id 
         JOIN __production prod ON c.production_id = prod.id 
         WHERE prod.institution_id = $1) as persons_count,
        (SELECT name FROM __institution WHERE id = $1) as institution_name
    `;
    
    const result = await pool.query(statsQuery, [institutionId]);
    const stats = result.rows[0];
    
    const responseData = {
      success: true,
      data: {
        institution: {
          id: institutionId,
          name: stats.institution_name
        },
        content: {
          persons: parseInt(stats.persons_count) || 0,
          productions: parseInt(stats.productions_count) || 0,
          total: (parseInt(stats.persons_count) || 0) + 
                 (parseInt(stats.productions_count) || 0)
        }
      }
    };
    
    console.log('📊 Sending editor stats response:', responseData);
    res.json(responseData);
  } catch (error) {
    console.error('Error fetching editor dashboard stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch dashboard statistics' });
  }
});

// Get comprehensive incomplete content statistics for editor's institution
router.get('/dashboard/incomplete-stats', async (req, res) => {
  try {
    console.log('📊 Getting comprehensive incomplete content stats for user:', req.user?.email);
    
    const institutionId = req.user.institution_id;
    
    if (!institutionId) {
      return res.status(400).json({ 
        success: false, 
        error: 'No institution assigned to editor' 
      });
    }    // Comprehensive completeness calculation for each content type
    const personsQuery = `
      SELECT 
        COUNT(*) as total_count,
        COUNT(CASE WHEN 
          (p.biography IS NOT NULL AND p.biography != '') AND
          (p.image_url IS NOT NULL AND p.image_url != '') AND
          (p.birth_year IS NOT NULL AND p.birth_year != '') AND
          (p.birth_place IS NOT NULL AND p.birth_place != '') AND
          (p.education IS NOT NULL AND p.education != '') AND
          (p.awards IS NOT NULL AND p.awards != '') AND
          (p.nationality IS NOT NULL AND p.nationality != '')
        THEN 1 END) as complete_count,
        COUNT(CASE WHEN 
          (p.biography IS NULL OR p.biography = '') OR
          (p.image_url IS NULL OR p.image_url = '') OR
          (p.birth_year IS NULL OR p.birth_year = '') OR
          (p.birth_place IS NULL OR p.birth_place = '') OR
          (p.education IS NULL OR p.education = '') OR
          (p.awards IS NULL OR p.awards = '') OR
          (p.nationality IS NULL OR p.nationality = '')
        THEN 1 END) as incomplete_count
      FROM __person p
      JOIN __cast c ON p.id = c.performer_id
      JOIN __production prod ON c.production_id = prod.id
      WHERE prod.institution_id = $1
    `;    const productionsQuery = `
      SELECT 
        COUNT(*) as total_count,
        COUNT(CASE WHEN 
          (synopsis IS NOT NULL AND synopsis != '') AND
          (image_url IS NOT NULL AND image_url != '') AND
          (director IS NOT NULL AND director != '') AND
          (venue IS NOT NULL AND venue != '') AND
          (premiere_date IS NOT NULL AND premiere_date != '') AND
          (production_cast IS NOT NULL AND production_cast != '') AND
          (production_type IS NOT NULL AND production_type != '') AND
          (duration IS NOT NULL AND duration != '') AND
          (genre IS NOT NULL AND genre != '') AND
          (description IS NOT NULL AND description != '')
        THEN 1 END) as complete_count,
        COUNT(CASE WHEN 
          (synopsis IS NULL OR synopsis = '') OR
          (image_url IS NULL OR image_url = '') OR
          (director IS NULL OR director = '') OR
          (venue IS NULL OR venue = '') OR
          (premiere_date IS NULL OR premiere_date = '') OR
          (production_cast IS NULL OR production_cast = '') OR
          (production_type IS NULL OR production_type = '') OR
          (duration IS NULL OR duration = '') OR
          (genre IS NULL OR genre = '') OR
          (description IS NULL OR description = '')
        THEN 1 END) as incomplete_count
      FROM __production
      WHERE institution_id = $1
    `;    // Execute queries (NOTE: __work table does not exist in this database)
    const [personsResult, productionsResult] = await Promise.all([
      pool.query(personsQuery, [institutionId]),
      pool.query(productionsQuery, [institutionId])
    ]);

    const persons = personsResult.rows[0];
    const productions = productionsResult.rows[0];

    const stats = {
      persons: {
        total: parseInt(persons.total_count) || 0,
        complete: parseInt(persons.complete_count) || 0,
        incomplete: parseInt(persons.incomplete_count) || 0,
        completion_percentage: persons.total_count > 0 ? 
          Math.round((parseInt(persons.complete_count) / parseInt(persons.total_count)) * 100) : 0
      },
      productions: {
        total: parseInt(productions.total_count) || 0,
        complete: parseInt(productions.complete_count) || 0,
        incomplete: parseInt(productions.incomplete_count) || 0,
        completion_percentage: productions.total_count > 0 ? 
          Math.round((parseInt(productions.complete_count) / parseInt(productions.total_count)) * 100) : 0
      }
    };

    // Calculate overall stats (only persons + productions, no works table)
    const totalItems = stats.persons.total + stats.productions.total;
    const totalComplete = stats.persons.complete + stats.productions.complete;
    const totalIncomplete = stats.persons.incomplete + stats.productions.incomplete;

    const overallStats = {
      total: totalItems,
      complete: totalComplete,
      incomplete: totalIncomplete,
      completion_percentage: totalItems > 0 ? Math.round((totalComplete / totalItems) * 100) : 0
    };

    console.log('📊 Comprehensive incomplete content stats:', { stats, overallStats });
    
    res.json({
      success: true,
      data: {
        breakdown: stats,
        overall: overallStats,
        institution_id: institutionId
      }
    });
  } catch (error) {
    console.error('Error fetching comprehensive incomplete content stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch comprehensive incomplete content statistics' });
  }
});

// Get incomplete content for a specific type (persons, productions, works)
router.get('/content/incomplete/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const limit = parseInt(req.query.limit) || 50;
    const institutionId = req.user.institution_id;
    
    console.log(`🔍 [EditorAPI] Getting incomplete ${type} for institution ${institutionId}, limit: ${limit}`);
    
    if (!institutionId) {
      return res.status(400).json({ 
        success: false, 
        error: 'No institution assigned to editor' 
      });
    }

    let query;
    
    if (type === 'persons') {
      // Calculate completion percentage based on ONLY existing fields
      query = `
        SELECT DISTINCT
          p.id,
          p.first_name,
          p.last_name,
          p.name,
          COALESCE(TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), p.name, 'Nume necunoscut') as title,
          p.biography,
          p.image_url,
          p.birth_year,
          p.birth_place,
          p.nationality,
          'persons' as type,
          -- Calculate completion percentage (only 6 key fields)
          ROUND(
            (
              (CASE WHEN p.biography IS NOT NULL AND p.biography != '' THEN 1 ELSE 0 END) +
              (CASE WHEN p.image_url IS NOT NULL AND p.image_url != '' THEN 1 ELSE 0 END) +
              (CASE WHEN p.birth_year IS NOT NULL THEN 1 ELSE 0 END) +
              (CASE WHEN p.birth_place IS NOT NULL AND p.birth_place != '' THEN 1 ELSE 0 END) +
              (CASE WHEN p.nationality IS NOT NULL AND p.nationality != '' THEN 1 ELSE 0 END) +
              (CASE WHEN (p.first_name IS NOT NULL AND p.first_name != '') OR (p.last_name IS NOT NULL AND p.last_name != '') THEN 1 ELSE 0 END)
            ) * 100.0 / 6
          ) as completion_percentage
        FROM __person p
        JOIN __cast c ON p.id = c.performer_id 
        JOIN __production prod ON c.production_id = prod.id
        WHERE prod.institution_id = $1
        AND (
          p.biography IS NULL OR p.biography = '' OR
          p.image_url IS NULL OR p.image_url = '' OR
          p.birth_year IS NULL OR
          p.birth_place IS NULL OR p.birth_place = '' OR
          p.nationality IS NULL OR p.nationality = '' OR
          ((p.first_name IS NULL OR p.first_name = '') AND (p.last_name IS NULL OR p.last_name = ''))
        )
        ORDER BY completion_percentage ASC, p.id
        LIMIT $2
      `;
      
    } else if (type === 'productions') {
      // Calculate completion percentage based on ONLY existing fields in __production
      query = `
        SELECT 
          id,
          title,
          title as name,
          synopsis,
          image_url,
          director,
          venue,
          premiere_date,
          duration,
          genre,
          description,
          'productions' as type,
          -- Calculate completion percentage (8 key fields that exist)
          ROUND(
            (
              (CASE WHEN synopsis IS NOT NULL AND synopsis != '' THEN 1 ELSE 0 END) +
              (CASE WHEN image_url IS NOT NULL AND image_url != '' THEN 1 ELSE 0 END) +
              (CASE WHEN director IS NOT NULL AND director != '' THEN 1 ELSE 0 END) +
              (CASE WHEN venue IS NOT NULL AND venue != '' THEN 1 ELSE 0 END) +
              (CASE WHEN premiere_date IS NOT NULL AND premiere_date != '' THEN 1 ELSE 0 END) +
              (CASE WHEN duration IS NOT NULL THEN 1 ELSE 0 END) +
              (CASE WHEN genre IS NOT NULL AND genre != '' THEN 1 ELSE 0 END) +
              (CASE WHEN description IS NOT NULL AND description != '' THEN 1 ELSE 0 END)
            ) * 100.0 / 8
          ) as completion_percentage
        FROM __production
        WHERE institution_id = $1
        AND (
          synopsis IS NULL OR synopsis = '' OR
          image_url IS NULL OR image_url = '' OR
          director IS NULL OR director = '' OR
          venue IS NULL OR venue = '' OR
          premiere_date IS NULL OR premiere_date = '' OR
          duration IS NULL OR
          genre IS NULL OR genre = '' OR
          description IS NULL OR description = ''
        )
        ORDER BY completion_percentage ASC, id
        LIMIT $2
      `;
        } else if (type === 'works') {
      // NOTE: __work table does not exist in this database schema
      return res.status(400).json({
        success: false,
        error: 'Works content type is not available in this database'
      });
      
    } else {
      return res.status(400).json({
        success: false,
        error: 'Invalid content type. Must be: persons or productions'
      });
    }
    
    const result = await pool.query(query, [institutionId, limit]);
    
    console.log(`📊 [EditorAPI] Found ${result.rows.length} incomplete ${type} items`);
    
    res.json({
      success: true,
      data: result.rows,
      total: result.rows.length
    });
      } catch (error) {
    const contentType = req.params.type || 'content';
    console.error(`❌ [EditorAPI] Error fetching incomplete ${contentType}:`, error);
    res.status(500).json({ 
      success: false, 
      error: `Failed to fetch incomplete ${contentType}`,
      details: error.message
    });
  }
});

// Get recent content for editor's institution
router.get('/content/recent', async (req, res) => {
  try {
    const institutionId = req.user.institution_id;

    if (!institutionId) {
      return res.status(400).json({ 
        success: false, 
        error: 'No institution assigned to editor' 
      });
    }    // Get content from editor's institution (persons and productions only)
    // NOTE: __work table does not exist in this database schema
    const query = `
      (SELECT DISTINCT p.id, 
              COALESCE(TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), 'Fără nume') as name,
              COALESCE(TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), 'Fără nume') as title, 
              'person' as type, 
              p.biography as description,
              p.birth_year::text as author,
              NULL as director,
              NULL as premiere_date
       FROM __person p
       JOIN __cast c ON p.id = c.performer_id
       JOIN __production prod ON c.production_id = prod.id
       WHERE prod.institution_id = $1)
      UNION
      (SELECT id, 
              COALESCE(title, 'Fără titlu') as name,
              COALESCE(title, 'Fără titlu') as title, 
              'production' as type, 
              description,
              NULL as author,
              director,
              premiere_date::text as premiere_date
       FROM __production 
       WHERE institution_id = $1)
      ORDER BY id DESC
    `;
    const result = await pool.query(query, [institutionId]);
    
    console.log(`📊 Found ${result.rows.length} content items for institution ${institutionId}`);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching recent content:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch recent content' });
  }
});

// ============= SYSTEM HEALTH =============

// Verify editor access
router.get('/verify-access', async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'editor access verified',
      user: {
        id: req.user.id,
        email: req.user.email,
        role: req.user.role,
        institution_id: req.user.institution_id
      }
    });
  } catch (error) {
    console.error('Error verifying editor access:', error);
    res.status(500).json({ success: false, error: 'Failed to verify access' });
  }
});

// ============= FORM FIELDS =============

// Get form fields for an entity type (for editors/moderators)
router.get('/form-fields/:entityType', async (req, res) => {
  try {
    const { entityType } = req.params;
    
    console.log(`📋 Getting form fields for ${entityType} - User: ${req.user?.email} (${req.user?.role})`);
    
    // Validate entity type
    const validEntityTypes = ['person', 'work', 'production', 'institution'];
    if (!validEntityTypes.includes(entityType)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid entity type'
      });
    }

    const query = `
      SELECT 
        field_id,
        entity_type,
        label as field_label,
        field_type,
        required as is_required,
        editable,
        custom,
        options as field_options,
        display_order,
        is_active,
        created_at
      FROM form_fields 
      WHERE entity_type = $1 
      ORDER BY display_order ASC, label ASC
    `;
    
    const result = await pool.query(query, [entityType]);
    
    console.log(`✅ Found ${result.rows.length} form fields for ${entityType}`);
    
    res.json({
      success: true,    data: result.rows
    });

  } catch (error) {
    console.error('Error getting form fields:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get form fields'
    });
  }
});

// ============= EDITABLE CONTENT MANAGEMENT FOR EDITORS =============

// Generic content update endpoint for EditableTextSection and EditableDropdownSection
// This allows editors to update content fields on entities
router.put('/:type/:entityId/content', async (req, res) => {
  try {
    const { type, entityId } = req.params;
    const { field, content } = req.body;
    
    console.log(`📋 [Editor] Updating content for ${type} ${entityId}, field: ${field}, content length: ${content?.length || 0}`);
    
    // Validate inputs
    if (!type || !entityId || !field) {
      return res.status(400).json({
        success: false,
        error: 'Type, entity ID, and field are required'
      });
    }

    // Map type to table name
    let tableName;
    switch (type) {
      case 'production':
        tableName = '__production';
        break;
      case 'person':
        tableName = '__person';
        break;
      case 'work':
        tableName = '__work';
        break;
      case 'institution':
        tableName = '__institution';
        break;
      default:
        return res.status(400).json({
          success: false,
          error: `Unsupported entity type: ${type}`
        });
    }

    // Check if entity exists
    const checkQuery = `SELECT id FROM ${tableName} WHERE id = $1`;
    const checkResult = await pool.query(checkQuery, [entityId]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: `${type} with ID ${entityId} not found`
      });
    }

    // VALIDATION: Check if the field exists in the table (case-insensitive)
    const columnCheckQuery = `
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = $1 
      AND LOWER(column_name) = LOWER($2)
    `;
    const columnCheckResult = await pool.query(columnCheckQuery, [tableName, field]);
    
    if (columnCheckResult.rows.length === 0) {
      console.error(`❌ Column '${field}' does not exist in table '${tableName}'`);
      
      // Try to add the column automatically (for TEXT fields only)
      try {
        console.log(`🔧 Attempting to add column '${field}' to table '${tableName}'...`);
        const alterQuery = `ALTER TABLE ${tableName} ADD COLUMN "${field}" TEXT`;
        await pool.query(alterQuery);
        console.log(`✅ Successfully added column '${field}' to table '${tableName}'`);
      } catch (alterError) {
        console.error(`❌ Failed to add column '${field}':`, alterError);
        return res.status(400).json({
          success: false,
          error: `Field '${field}' does not exist in ${type} table and could not be created automatically.`
        });
      }
    }

    // Update the specific field
    // Sync title_ro to title (and name_ro to name) for backward compatibility
    let updateQuery;
    const syncFields = {
      'title_ro': 'title',
      'name_ro': 'name'
    };
    
    if (syncFields[field]) {
      const mainField = syncFields[field];
      updateQuery = `UPDATE ${tableName} SET "${field}" = $1, "${mainField}" = $1, updated_at = NOW() WHERE id = $2 RETURNING *`;
      console.log(`🔄 Syncing ${field} to ${mainField} for backward compatibility`);
    } else {
      updateQuery = `UPDATE ${tableName} SET "${field}" = $1, updated_at = NOW() WHERE id = $2 RETURNING *`;
    }
    
    const updateResult = await pool.query(updateQuery, [content || '', entityId]);
    
    if (updateResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: `Failed to update ${type}`
      });
    }
    
    console.log(`✅ [Editor] Successfully updated ${field} for ${type} ${entityId}`);
    
    res.json({
      success: true,
      data: updateResult.rows[0],
      message: `Successfully updated ${field}`
    });

  } catch (error) {
    console.error(`❌ [Editor] Error updating content:`, error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to update content'
    });
  }
});

module.exports = router;
