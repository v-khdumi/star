const pool = require('../config/database');
const TableAutoCreator = require('../utils/tableAutoCreator');

class WorkService {
    
    static async create(data) {
        try {
            // Ensure __work table exists
            await TableAutoCreator.ensureTableExists('work');
            
            // Ensure all columns exist for the data we're about to save
            await TableAutoCreator.ensureColumnsExist('work', data);
            
            // Separate dynamic fields from regular data and exclude id
            const { dynamicFields, id, ...workData } = data;
            
            // Insert work record (without ID to let PostgreSQL auto-generate)
            const workQuery = `
                INSERT INTO __work (${Object.keys(workData).join(', ')})
                VALUES (${Object.keys(workData).map((_, i) => `$${i + 1}`).join(', ')})
                RETURNING *
            `;
            
            const workResult = await pool.query(workQuery, Object.values(workData));
            const work = workResult.rows[0];
            
            // Save dynamic fields if any
            if (dynamicFields && Object.keys(dynamicFields).length > 0) {
                await this.saveDynamicFields(work.id, dynamicFields);
            }
            
            console.log(`✅ Work created with ID: ${work.id}`);
            return work;
            
        } catch (error) {
            console.error('❌ Error creating work:', error);
            throw error;
        }
    }
    
    static async update(id, data) {
        try {
            // Ensure all columns exist for the data we're about to save
            await TableAutoCreator.ensureColumnsExist('work', data);
            
            // Separate dynamic fields from regular data
            const { dynamicFields, id: _, ...workData } = data;
            
            if (Object.keys(workData).length > 0) {
                const updateQuery = `
                    UPDATE __work 
                    SET ${Object.keys(workData).map((key, i) => `${key} = $${i + 1}`).join(', ')}
                    WHERE id = $${Object.keys(workData).length + 1}
                    RETURNING *
                `;
                
                const result = await pool.query(updateQuery, [...Object.values(workData), id]);
                
                if (result.rows.length === 0) {
                    return null;
                }
                
                const work = result.rows[0];
                
                // Update dynamic fields if any
                if (dynamicFields && Object.keys(dynamicFields).length > 0) {
                    await this.updateDynamicFields(work.id, dynamicFields);
                }
                
                console.log(`✅ Work updated with ID: ${work.id}`);
                return work;
            }
            
            // If no regular data, just handle dynamic fields
            if (dynamicFields && Object.keys(dynamicFields).length > 0) {
                await this.updateDynamicFields(id, dynamicFields);
            }
            
            return await this.findById(id);
            
        } catch (error) {
            console.error('❌ Error updating work:', error);
            throw error;
        }
    }
    
    static async findById(id) {
        try {
            const workQuery = 'SELECT * FROM __work WHERE id = $1';
            const result = await pool.query(workQuery, [id]);
            
            if (result.rows.length === 0) {
                return null;
            }
            
            const work = result.rows[0];
            
            // Load dynamic fields
            work.dynamicFields = await this.loadDynamicFields(work.id);
            
            return work;
        } catch (error) {
            console.error('❌ Error finding work:', error);
            throw error;
        }
    }
    
    static async findAll(limit = 100, offset = 0) {
        try {
            const query = `
                SELECT * FROM __work 
                ORDER BY id DESC
                LIMIT $1 OFFSET $2
            `;
            const result = await pool.query(query, [limit, offset]);
            
            // Load dynamic fields for each work
            for (let work of result.rows) {
                work.dynamicFields = await this.loadDynamicFields(work.id);
            }
            
            return result.rows;
        } catch (error) {
            console.error('❌ Error finding works:', error);
            throw error;
        }
    }
    
    static async delete(id) {
        try {
            // Delete dynamic fields first
            await this.deleteDynamicFields(id);
            
            // Delete the work
            const query = 'DELETE FROM __work WHERE id = $1 RETURNING *';
            const result = await pool.query(query, [id]);
            
            if (result.rows.length === 0) {
                return null;
            }
            
            console.log(`✅ Work deleted with ID: ${id}`);
            return result.rows[0];
        } catch (error) {
            console.error('❌ Error deleting work:', error);
            throw error;
        }
    }
    
    // Dynamic fields management
    static async saveDynamicFields(workId, dynamicFields) {
        try {
            for (const [fieldId, value] of Object.entries(dynamicFields)) {
                // Get field definition
                const fieldResult = await pool.query(
                    'SELECT id FROM form_fields WHERE entity_type = $1 AND field_id = $2',
                    ['work', fieldId]
                );
                
                if (fieldResult.rows.length > 0) {
                    const fieldDbId = fieldResult.rows[0].id;
                    
                    // Upsert field value
                    await pool.query(`
                        INSERT INTO form_field_values (entity_type, entity_id, field_id, field_value)
                        VALUES ($1, $2, $3, $4)
                        ON CONFLICT (entity_type, entity_id, field_id) DO UPDATE SET
                            field_value = EXCLUDED.field_value,
                            updated_at = CURRENT_TIMESTAMP
                    `, ['work', workId, fieldDbId, value]);
                }
            }
        } catch (error) {
            console.error('❌ Error saving dynamic fields:', error);
        }
    }
    
    static async updateDynamicFields(workId, dynamicFields) {
        return await this.saveDynamicFields(workId, dynamicFields);
    }
    
    static async loadDynamicFields(workId) {
        try {
            const result = await pool.query(`
                SELECT ff.field_id, ffv.field_value
                FROM form_fields ff
                LEFT JOIN form_field_values ffv ON ff.id = ffv.field_id 
                    AND ffv.entity_type = 'work' 
                    AND ffv.entity_id = $1
                WHERE ff.entity_type = 'work' AND ff.is_active = true
            `, [workId]);
            
            const dynamicFields = {};
            result.rows.forEach(row => {
                dynamicFields[row.field_id] = row.field_value || '';
            });
            
            return dynamicFields;
            
        } catch (error) {
            console.error('❌ Error loading dynamic fields:', error);
            return {};
        }
    }
    
    static async deleteDynamicFields(workId) {
        try {
            await pool.query(
                'DELETE FROM form_field_values WHERE entity_type = $1 AND entity_id = $2',
                ['work', workId]
            );
        } catch (error) {
            console.error('❌ Error deleting dynamic fields:', error);
        }
    }
}

module.exports = WorkService;