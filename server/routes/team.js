// Routes for managing production team (credits and roles)

const express = require('express');
const { getPool } = require('../config/database');

const router = express.Router();

// ============= PRODUCTION CREDITS (PRESTAȚII) =============

/**
 * GET /api/productions/:id/credits
 * Get all credits for a production
 */
router.get('/productions/:id/credits', async (req, res) => {
    console.log(`📋 Getting credits for production ${req.params.id}`);
    
    try {
        const pool = getPool();
        const { id } = req.params;
        
        const result = await pool.query(`
            SELECT 
                pc.id,
                pc.production_id,
                pc.person_id,
                pc.institution_id,
                pc.credit_type,
                pc.rank,
                pc.created_at,
                pc.updated_at,
                p.first_name,
                p.last_name,
                p.birth_year,
                i.name as institution_name,
                i.type as institution_type,
                i.city as institution_city
            FROM __production_credit pc
            LEFT JOIN __person p ON pc.person_id = p.id
            LEFT JOIN __institution i ON pc.institution_id = i.id
            WHERE pc.production_id = $1
            ORDER BY pc.rank ASC, pc.id ASC
        `, [id]);
        
        console.log(`✅ Found ${result.rows.length} credits`);
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('❌ Error getting production credits:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * POST /api/productions/:id/credits
 * Add a new credit to a production
 * Body: { person_id?, institution_id?, credit_type, rank? }
 */
router.post('/productions/:id/credits', async (req, res) => {
    console.log(`➕ Adding credit to production ${req.params.id}`, req.body);
    
    try {
        const pool = getPool();
        const { id } = req.params;
        const { person_id, institution_id, credit_type, rank } = req.body;
        
        // Validation: must have either person_id OR institution_id
        if (!person_id && !institution_id) {
            return res.status(400).json({ 
                success: false, 
                error: 'Either person_id or institution_id is required' 
            });
        }
        
        if (person_id && institution_id) {
            return res.status(400).json({ 
                success: false, 
                error: 'Cannot specify both person_id and institution_id' 
            });
        }
        
        if (!credit_type) {
            return res.status(400).json({ 
                success: false, 
                error: 'credit_type is required' 
            });
        }
        
        // If rank not provided, set to max + 1
        let finalRank = rank;
        if (finalRank === undefined || finalRank === null) {
            const maxRankResult = await pool.query(
                'SELECT COALESCE(MAX(rank), -1) as max_rank FROM __production_credit WHERE production_id = $1',
                [id]
            );
            finalRank = maxRankResult.rows[0].max_rank + 1;
        }
        
        const result = await pool.query(`
            INSERT INTO __production_credit 
                (production_id, person_id, institution_id, credit_type, rank, created_at, updated_at)
            VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
            RETURNING *
        `, [id, person_id || null, institution_id || null, credit_type, finalRank]);
        
        // Fetch the full credit with joined data
        const fullCredit = await pool.query(`
            SELECT 
                pc.*,
                p.first_name,
                p.last_name,
                p.birth_year,
                i.name as institution_name,
                i.type as institution_type,
                i.city as institution_city
            FROM __production_credit pc
            LEFT JOIN __person p ON pc.person_id = p.id
            LEFT JOIN __institution i ON pc.institution_id = i.id
            WHERE pc.id = $1
        `, [result.rows[0].id]);
        
        console.log('✅ Credit added successfully');
        res.status(201).json({ success: true, data: fullCredit.rows[0] });
    } catch (error) {
        console.error('❌ Error adding credit:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * PUT /api/productions/:id/credits/:creditId
 * Update an existing credit
 * Body: { person_id?, institution_id?, credit_type?, rank? }
 */
router.put('/productions/:id/credits/:creditId', async (req, res) => {
    console.log(`✏️  Updating credit ${req.params.creditId}`, req.body);
    
    try {
        const pool = getPool();
        const { id, creditId } = req.params;
        const { person_id, institution_id, credit_type, rank } = req.body;
        
        // Validation: if both person_id and institution_id are provided, reject
        if (person_id && institution_id) {
            return res.status(400).json({ 
                success: false, 
                error: 'Cannot specify both person_id and institution_id' 
            });
        }
        
        // Build dynamic update query
        const updates = [];
        const values = [];
        let paramCount = 1;
        
        if (person_id !== undefined) {
            updates.push(`person_id = $${paramCount}`);
            values.push(person_id || null);
            paramCount++;
            
            // If setting person_id, clear institution_id
            if (person_id) {
                updates.push(`institution_id = NULL`);
            }
        }
        
        if (institution_id !== undefined) {
            updates.push(`institution_id = $${paramCount}`);
            values.push(institution_id || null);
            paramCount++;
            
            // If setting institution_id, clear person_id
            if (institution_id) {
                updates.push(`person_id = NULL`);
            }
        }
        
        if (credit_type !== undefined) {
            updates.push(`credit_type = $${paramCount}`);
            values.push(credit_type);
            paramCount++;
        }
        
        if (rank !== undefined) {
            updates.push(`rank = $${paramCount}`);
            values.push(rank);
            paramCount++;
        }
        
        if (updates.length === 0) {
            return res.status(400).json({ 
                success: false, 
                error: 'No fields to update' 
            });
        }
        
        updates.push(`updated_at = NOW()`);
        
        // Add WHERE conditions
        values.push(creditId);
        const creditIdParam = `$${paramCount}`;
        paramCount++;
        
        values.push(id);
        const productionIdParam = `$${paramCount}`;
        
        const updateQuery = `
            UPDATE __production_credit 
            SET ${updates.join(', ')}
            WHERE id = ${creditIdParam} AND production_id = ${productionIdParam}
            RETURNING *
        `;
        
        const result = await pool.query(updateQuery, values);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'Credit not found' 
            });
        }
        
        // Fetch the full credit with joined data
        const fullCredit = await pool.query(`
            SELECT 
                pc.*,
                p.first_name,
                p.last_name,
                p.birth_year,
                i.name as institution_name,
                i.type as institution_type,
                i.city as institution_city
            FROM __production_credit pc
            LEFT JOIN __person p ON pc.person_id = p.id
            LEFT JOIN __institution i ON pc.institution_id = i.id
            WHERE pc.id = $1
        `, [result.rows[0].id]);
        
        console.log('✅ Credit updated successfully');
        res.json({ success: true, data: fullCredit.rows[0] });
    } catch (error) {
        console.error('❌ Error updating credit:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * DELETE /api/productions/:id/credits/:creditId
 * Delete a credit
 */
router.delete('/productions/:id/credits/:creditId', async (req, res) => {
    console.log(`🗑️  Deleting credit ${req.params.creditId}`);
    
    try {
        const pool = getPool();
        const { id, creditId } = req.params;
        
        const result = await pool.query(
            'DELETE FROM __production_credit WHERE id = $1 AND production_id = $2 RETURNING id',
            [creditId, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'Credit not found' 
            });
        }
        
        console.log('✅ Credit deleted successfully');
        res.json({ success: true, message: 'Credit deleted' });
    } catch (error) {
        console.error('❌ Error deleting credit:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * PUT /api/productions/:id/credits/reorder
 * Reorder credits (update multiple ranks at once)
 * Body: { credits: [{ id, rank }, ...] }
 */
router.put('/productions/:id/credits/reorder', async (req, res) => {
    console.log(`🔄 Reordering credits for production ${req.params.id}`);
    
    try {
        const pool = getPool();
        const { id } = req.params;
        const { credits } = req.body;
        
        if (!credits || !Array.isArray(credits)) {
            return res.status(400).json({ 
                success: false, 
                error: 'credits array is required' 
            });
        }
        
        // Use a transaction to update all ranks atomically
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            
            for (const credit of credits) {
                await client.query(
                    'UPDATE __production_credit SET rank = $1, updated_at = NOW() WHERE id = $2 AND production_id = $3',
                    [credit.rank, credit.id, id]
                );
            }
            
            await client.query('COMMIT');
            console.log('✅ Credits reordered successfully');
            res.json({ success: true, message: 'Credits reordered' });
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('❌ Error reordering credits:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============= PRODUCTION ROLES (DISTRIBUȚIE) =============

/**
 * GET /api/productions/:id/roles
 * Get all roles (cast) for a production
 */
router.get('/productions/:id/roles', async (req, res) => {
    console.log(`🎭 Getting roles for production ${req.params.id}`);
    
    try {
        const pool = getPool();
        const { id } = req.params;
        
        const result = await pool.query(`
            SELECT 
                pr.id,
                pr.production_id,
                pr.person_id,
                pr.role_name,
                pr.rank,
                pr.created_at,
                pr.updated_at,
                p.first_name,
                p.last_name,
                p.birth_year
            FROM __production_role pr
            LEFT JOIN __person p ON pr.person_id = p.id
            WHERE pr.production_id = $1
            ORDER BY pr.rank ASC, pr.id ASC
        `, [id]);
        
        console.log(`✅ Found ${result.rows.length} roles`);
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('❌ Error getting production roles:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * POST /api/productions/:id/roles
 * Add a new role to a production
 * Body: { person_id, role_name, rank? }
 */
router.post('/productions/:id/roles', async (req, res) => {
    console.log(`➕ Adding role to production ${req.params.id}`, req.body);
    
    try {
        const pool = getPool();
        const { id } = req.params;
        const { person_id, role_name, rank } = req.body;
        
        // Validation
        if (!person_id) {
            return res.status(400).json({ 
                success: false, 
                error: 'person_id is required' 
            });
        }
        
        if (!role_name || role_name.trim() === '') {
            return res.status(400).json({ 
                success: false, 
                error: 'role_name is required' 
            });
        }
        
        // If rank not provided, set to max + 1
        let finalRank = rank;
        if (finalRank === undefined || finalRank === null) {
            const maxRankResult = await pool.query(
                'SELECT COALESCE(MAX(rank), -1) as max_rank FROM __production_role WHERE production_id = $1',
                [id]
            );
            finalRank = maxRankResult.rows[0].max_rank + 1;
        }
        
        const result = await pool.query(`
            INSERT INTO __production_role 
                (production_id, person_id, role_name, rank, created_at, updated_at)
            VALUES ($1, $2, $3, $4, NOW(), NOW())
            RETURNING *
        `, [id, person_id, role_name.trim(), finalRank]);
        
        // Fetch the full role with joined data
        const fullRole = await pool.query(`
            SELECT 
                pr.*,
                p.first_name,
                p.last_name,
                p.birth_year
            FROM __production_role pr
            LEFT JOIN __person p ON pr.person_id = p.id
            WHERE pr.id = $1
        `, [result.rows[0].id]);
        
        console.log('✅ Role added successfully');
        res.status(201).json({ success: true, data: fullRole.rows[0] });
    } catch (error) {
        console.error('❌ Error adding role:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * PUT /api/productions/:id/roles/:roleId
 * Update an existing role
 * Body: { person_id?, role_name?, rank? }
 */
router.put('/productions/:id/roles/:roleId', async (req, res) => {
    console.log(`✏️  Updating role ${req.params.roleId}`, req.body);
    
    try {
        const pool = getPool();
        const { id, roleId } = req.params;
        const { person_id, role_name, rank } = req.body;
        
        // Build dynamic update query
        const updates = [];
        const values = [];
        let paramCount = 1;
        
        if (person_id !== undefined) {
            updates.push(`person_id = $${paramCount}`);
            values.push(person_id);
            paramCount++;
        }
        
        if (role_name !== undefined) {
            if (!role_name || role_name.trim() === '') {
                return res.status(400).json({ 
                    success: false, 
                    error: 'role_name cannot be empty' 
                });
            }
            updates.push(`role_name = $${paramCount}`);
            values.push(role_name.trim());
            paramCount++;
        }
        
        if (rank !== undefined) {
            updates.push(`rank = $${paramCount}`);
            values.push(rank);
            paramCount++;
        }
        
        if (updates.length === 0) {
            return res.status(400).json({ 
                success: false, 
                error: 'No fields to update' 
            });
        }
        
        updates.push(`updated_at = NOW()`);
        
        // Add WHERE conditions
        values.push(roleId);
        const roleIdParam = `$${paramCount}`;
        paramCount++;
        
        values.push(id);
        const productionIdParam = `$${paramCount}`;
        
        const updateQuery = `
            UPDATE __production_role 
            SET ${updates.join(', ')}
            WHERE id = ${roleIdParam} AND production_id = ${productionIdParam}
            RETURNING *
        `;
        
        const result = await pool.query(updateQuery, values);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'Role not found' 
            });
        }
        
        // Fetch the full role with joined data
        const fullRole = await pool.query(`
            SELECT 
                pr.*,
                p.first_name,
                p.last_name,
                p.birth_year
            FROM __production_role pr
            LEFT JOIN __person p ON pr.person_id = p.id
            WHERE pr.id = $1
        `, [result.rows[0].id]);
        
        console.log('✅ Role updated successfully');
        res.json({ success: true, data: fullRole.rows[0] });
    } catch (error) {
        console.error('❌ Error updating role:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * DELETE /api/productions/:id/roles/:roleId
 * Delete a role
 */
router.delete('/productions/:id/roles/:roleId', async (req, res) => {
    console.log(`🗑️  Deleting role ${req.params.roleId}`);
    
    try {
        const pool = getPool();
        const { id, roleId } = req.params;
        
        const result = await pool.query(
            'DELETE FROM __production_role WHERE id = $1 AND production_id = $2 RETURNING id',
            [roleId, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'Role not found' 
            });
        }
        
        console.log('✅ Role deleted successfully');
        res.json({ success: true, message: 'Role deleted' });
    } catch (error) {
        console.error('❌ Error deleting role:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * PUT /api/productions/:id/roles/reorder
 * Reorder roles (update multiple ranks at once)
 * Body: { roles: [{ id, rank }, ...] }
 */
router.put('/productions/:id/roles/reorder', async (req, res) => {
    console.log(`🔄 Reordering roles for production ${req.params.id}`);
    
    try {
        const pool = getPool();
        const { id } = req.params;
        const { roles } = req.body;
        
        if (!roles || !Array.isArray(roles)) {
            return res.status(400).json({ 
                success: false, 
                error: 'roles array is required' 
            });
        }
        
        // Use a transaction to update all ranks atomically
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            
            for (const role of roles) {
                await client.query(
                    'UPDATE __production_role SET rank = $1, updated_at = NOW() WHERE id = $2 AND production_id = $3',
                    [role.rank, role.id, id]
                );
            }
            
            await client.query('COMMIT');
            console.log('✅ Roles reordered successfully');
            res.json({ success: true, message: 'Roles reordered' });
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('❌ Error reordering roles:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// ============= UTILITY ENDPOINTS =============

/**
 * GET /api/persons/search
 * Search persons for autocomplete
 * Query params: q (search term), limit (default 20), offset (default 0)
 */
router.get('/persons/search', async (req, res) => {
    const { q, limit = 20, offset = 0 } = req.query;
    const limitNum = Math.min(parseInt(limit) || 20, 100); // Max 100
    const offsetNum = parseInt(offset) || 0;
    
    console.log(`🔍 Searching persons: "${q}" (limit: ${limitNum}, offset: ${offsetNum})`);
    
    try {
        const pool = getPool();
        
        if (!q || q.trim() === '') {
            // Return recent persons if no search term - with pagination
            const result = await pool.query(`
                SELECT id, first_name, last_name, birth_year
                FROM __person
                ORDER BY updated_at DESC NULLS LAST, created_at DESC
                LIMIT $1 OFFSET $2
            `, [limitNum, offsetNum]);
            
            // Get total count for pagination info
            const countResult = await pool.query(`SELECT COUNT(*) FROM __person`);
            const total = parseInt(countResult.rows[0].count);
            
            return res.json({ 
                success: true, 
                data: result.rows,
                total,
                limit: limitNum,
                offset: offsetNum,
                hasMore: offsetNum + result.rows.length < total
            });
        }
        
        const searchTerm = `%${q.toLowerCase()}%`;
        const result = await pool.query(`
            SELECT id, first_name, last_name, birth_year
            FROM __person
            WHERE 
                LOWER(first_name) LIKE $1 OR
                LOWER(last_name) LIKE $1 OR
                LOWER(first_name || ' ' || last_name) LIKE $1
            ORDER BY 
                CASE 
                    WHEN LOWER(last_name) LIKE $2 THEN 1
                    WHEN LOWER(first_name) LIKE $2 THEN 2
                    ELSE 3
                END,
                last_name, first_name
            LIMIT $3 OFFSET $4
        `, [searchTerm, `${q.toLowerCase()}%`, limitNum, offsetNum]);
        
        // Get total count for search results
        const countResult = await pool.query(`
            SELECT COUNT(*) FROM __person
            WHERE 
                LOWER(first_name) LIKE $1 OR
                LOWER(last_name) LIKE $1 OR
                LOWER(first_name || ' ' || last_name) LIKE $1
        `, [searchTerm]);
        const total = parseInt(countResult.rows[0].count);
        
        console.log(`✅ Found ${result.rows.length} persons (total: ${total})`);
        res.json({ 
            success: true, 
            data: result.rows,
            total,
            limit: limitNum,
            offset: offsetNum,
            hasMore: offsetNum + result.rows.length < total
        });
    } catch (error) {
        console.error('❌ Error searching persons:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * GET /api/institutions/search
 * Search institutions for autocomplete
 * Query params: q (search term)
 */
router.get('/institutions/search', async (req, res) => {
    const { q } = req.query;
    
    console.log(`🔍 Searching institutions: "${q}"`);
    
    try {
        const pool = getPool();
        
        if (!q || q.trim() === '') {
            // Return recent institutions if no search term
            const result = await pool.query(`
                SELECT id, name, type, city
                FROM __institution
                ORDER BY updated_at DESC NULLS LAST, created_at DESC
                LIMIT 50
            `);
            
            return res.json({ success: true, data: result.rows });
        }
        
        const searchTerm = `%${q.toLowerCase()}%`;
        const result = await pool.query(`
            SELECT id, name, type, city
            FROM __institution
            WHERE 
                LOWER(name) LIKE $1 OR
                LOWER(city) LIKE $1
            ORDER BY 
                CASE 
                    WHEN LOWER(name) LIKE $2 THEN 1
                    ELSE 2
                END,
                name
            LIMIT 50
        `, [searchTerm, `${q.toLowerCase()}%`]);
        
        console.log(`✅ Found ${result.rows.length} institutions`);
        res.json({ success: true, data: result.rows });
    } catch (error) {
        console.error('❌ Error searching institutions:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * GET /api/credit-types
 * Get list of common credit types
 */
router.get('/credit-types', async (req, res) => {
    console.log('📋 Getting credit types');
    
    try {
        const pool = getPool();
        
        // Get credit types that are actually used in the database
        const usedTypes = await pool.query(`
            SELECT DISTINCT credit_type
            FROM __production_credit
            WHERE credit_type IS NOT NULL AND credit_type != ''
            ORDER BY credit_type
        `);
        
        // Combine with common credit types
        const commonTypes = [
            'Regizor',
            'Regizor asistent',
            'Scenograf',
            'Costume',
            'Muzica',
            'Coregrafie',
            'Lumini',
            'Video',
            'Sunet',
            'Traducere',
            'Dramaturg',
            'Producer',
            'Manager de producție',
            'Inspector de scenă',
            'Recuzită',
            'Mască',
            'Coafură'
        ];
        
        // Merge and deduplicate
        const allTypes = new Set([
            ...usedTypes.rows.map(row => row.credit_type),
            ...commonTypes
        ]);
        
        const sortedTypes = Array.from(allTypes).sort();
        
        console.log(`✅ Returning ${sortedTypes.length} credit types`);
        res.json({ success: true, data: sortedTypes });
    } catch (error) {
        console.error('❌ Error getting credit types:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * POST /api/persons/quick-add
 * Quick add a person (minimal form)
 * Body: { first_name, last_name, birth_year? }
 */
router.post('/persons/quick-add', async (req, res) => {
    console.log('➕ Quick adding person', req.body);
    
    try {
        const pool = getPool();
        const { first_name, last_name, birth_year } = req.body;
        
        // Validation
        if (!first_name || first_name.trim() === '') {
            return res.status(400).json({ 
                success: false, 
                error: 'first_name is required' 
            });
        }
        
        if (!last_name || last_name.trim() === '') {
            return res.status(400).json({ 
                success: false, 
                error: 'last_name is required' 
            });
        }
        
        const result = await pool.query(`
            INSERT INTO __person 
                (first_name, last_name, birth_year, created_at, updated_at)
            VALUES ($1, $2, $3, NOW(), NOW())
            RETURNING id, first_name, last_name, birth_year
        `, [first_name.trim(), last_name.trim(), birth_year || null]);
        
        console.log('✅ Person quick-added successfully');
        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('❌ Error quick-adding person:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

/**
 * POST /api/institutions/quick-add
 * Quick add an institution (minimal form)
 * Body: { name, type?, city? }
 */
router.post('/institutions/quick-add', async (req, res) => {
    console.log('➕ Quick adding institution', req.body);
    
    try {
        const pool = getPool();
        const { name, type, city } = req.body;
        
        // Validation
        if (!name || name.trim() === '') {
            return res.status(400).json({ 
                success: false, 
                error: 'name is required' 
            });
        }
        
        const result = await pool.query(`
            INSERT INTO __institution 
                (name, type, city, created_at, updated_at)
            VALUES ($1, $2, $3, NOW(), NOW())
            RETURNING id, name, type, city
        `, [name.trim(), type?.trim() || null, city?.trim() || null]);
        
        console.log('✅ Institution quick-added successfully');
        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
        console.error('❌ Error quick-adding institution:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
