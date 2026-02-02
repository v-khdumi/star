const pool = require('../config/database');

class OrganizationService {
    /**
     * Create a new organization
     */
    static async create(data) {
        try {
            console.log('📝 Creating organization:', data);

            const { name, name_en, type, country, city, founded_year, website, description, notes } = data;

            // Validate required field
            if (!name) {
                throw new Error('Organization name is required');
            }

            // Check for duplicates
            const duplicateQuery = `
                SELECT * FROM __organization
                WHERE LOWER(name) = LOWER($1)
            `;
            const duplicateResult = await pool.query(duplicateQuery, [name]);

            if (duplicateResult.rows.length > 0) {
                const error = new Error('Organization with this name already exists');
                error.duplicates = duplicateResult.rows;
                throw error;
            }

            // Insert organization
            const insertQuery = `
                INSERT INTO __organization 
                (name, name_en, type, country, city, founded_year, website, description, notes)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                RETURNING *
            `;

            const result = await pool.query(insertQuery, [
                name,
                name_en || null,
                type || null,
                country || null,
                city || null,
                founded_year || null,
                website || null,
                description || null,
                notes || null
            ]);

            console.log(`✅ Organization created with ID: ${result.rows[0].id}`);
            return result.rows[0];
        } catch (error) {
            console.error('❌ Error creating organization:', error);
            throw error;
        }
    }

    /**
     * Update an existing organization
     */
    static async update(id, data) {
        try {
            console.log(`📝 Updating organization ID ${id}:`, data);

            const { name, name_en, type, country, city, founded_year, website, description, notes } = data;

            // Check if organization exists
            const existingOrg = await this.getById(id);
            if (!existingOrg) {
                throw new Error('Organization not found');
            }

            // Check for duplicate name (excluding current organization)
            if (name && name !== existingOrg.name) {
                const duplicateQuery = `
                    SELECT * FROM __organization
                    WHERE LOWER(name) = LOWER($1) AND id != $2
                `;
                const duplicateResult = await pool.query(duplicateQuery, [name, id]);

                if (duplicateResult.rows.length > 0) {
                    throw new Error('Organization with this name already exists');
                }
            }

            // Update organization
            const updateQuery = `
                UPDATE __organization
                SET 
                    name = COALESCE($1, name),
                    name_en = $2,
                    type = $3,
                    country = $4,
                    city = $5,
                    founded_year = $6,
                    website = $7,
                    description = $8,
                    notes = $9,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = $10
                RETURNING *
            `;

            const result = await pool.query(updateQuery, [
                name || existingOrg.name,
                name_en,
                type,
                country,
                city,
                founded_year,
                website,
                description,
                notes,
                id
            ]);

            console.log(`✅ Organization ID ${id} updated successfully`);
            return result.rows[0];
        } catch (error) {
            console.error(`❌ Error updating organization ID ${id}:`, error);
            throw error;
        }
    }

    /**
     * Delete an organization
     */
    static async delete(id) {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            console.log(`🗑️  Starting deletion of organization ID ${id}...`);

            // Check if organization is used in any performances
            const usageQuery = `
                SELECT COUNT(*) as usage_count
                FROM __performance
                WHERE organization_id = $1
            `;
            const usageResult = await client.query(usageQuery, [id]);
            const usageCount = parseInt(usageResult.rows[0].usage_count, 10);

            if (usageCount > 0) {
                throw new Error(`Cannot delete organization. It is used in ${usageCount} performance credit(s).`);
            }

            // Delete organization
            const deleteQuery = 'DELETE FROM __organization WHERE id = $1 RETURNING id';
            const result = await client.query(deleteQuery, [id]);

            if (result.rows.length === 0) {
                throw new Error('Organization not found');
            }

            await client.query('COMMIT');
            console.log(`✅ Organization ID ${id} deleted successfully`);
            return { success: true, message: 'Organization deleted successfully' };
        } catch (error) {
            await client.query('ROLLBACK');
            console.error(`❌ Error deleting organization ID ${id}:`, error);
            throw error;
        } finally {
            client.release();
        }
    }

    /**
     * Get organization by ID
     */
    static async getById(id) {
        try {
            const query = 'SELECT * FROM __organization WHERE id = $1';
            const result = await pool.query(query, [id]);
            return result.rows[0] || null;
        } catch (error) {
            console.error(`❌ Error fetching organization ID ${id}:`, error);
            throw error;
        }
    }

    /**
     * Search organizations
     */
    static async search(searchTerm, limit = 20) {
        try {
            const query = `
                SELECT 
                    id,
                    name,
                    name_en,
                    type,
                    country,
                    city,
                    founded_year,
                    website
                FROM __organization
                WHERE 
                    name ILIKE $1
                    OR name_en ILIKE $1
                    OR type ILIKE $1
                    OR city ILIKE $1
                ORDER BY name ASC
                LIMIT $2
            `;

            const searchPattern = `%${searchTerm}%`;
            const result = await pool.query(query, [searchPattern, limit]);

            console.log(`🔍 Found ${result.rows.length} organizations matching "${searchTerm}"`);
            return result.rows;
        } catch (error) {
            console.error('❌ Error searching organizations:', error);
            throw error;
        }
    }

    /**
     * List all organizations with pagination
     */
    static async list(page = 1, limit = 50, filters = {}) {
        try {
            const offset = (page - 1) * limit;
            const whereClauses = [];
            const params = [];
            let paramIndex = 1;

            // Apply filters
            if (filters.type) {
                whereClauses.push(`type ILIKE $${paramIndex}`);
                params.push(`%${filters.type}%`);
                paramIndex++;
            }

            if (filters.country) {
                whereClauses.push(`country ILIKE $${paramIndex}`);
                params.push(`%${filters.country}%`);
                paramIndex++;
            }

            if (filters.search) {
                whereClauses.push(`(name ILIKE $${paramIndex} OR name_en ILIKE $${paramIndex})`);
                params.push(`%${filters.search}%`);
                paramIndex++;
            }

            const whereClause = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

            // Get total count
            const countQuery = `SELECT COUNT(*) as total FROM __organization ${whereClause}`;
            const countResult = await pool.query(countQuery, params);
            const total = parseInt(countResult.rows[0].total, 10);

            // Get paginated data
            const dataQuery = `
                SELECT *
                FROM __organization
                ${whereClause}
                ORDER BY name ASC
                LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
            `;
            params.push(limit, offset);

            const result = await pool.query(dataQuery, params);

            return {
                data: result.rows,
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            };
        } catch (error) {
            console.error('❌ Error listing organizations:', error);
            throw error;
        }
    }
}

module.exports = OrganizationService;
