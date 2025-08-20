const pool = require('../config/database');
const TableAutoCreator = require('../utils/tableAutoCreator');

class ProductionService {
    
    static async create(data) {
        try {
            // Ensure __production table exists
            await TableAutoCreator.ensureTableExists('production');
            
            // Ensure all columns exist for the data we're about to save
            await TableAutoCreator.ensureColumnsExist('production', data);
              // Separate dynamic fields from regular data and exclude id
            const { dynamicFields, id, ...productionData } = data;
            
            // Insert production record (without ID to let PostgreSQL auto-generate)
            const productionQuery = `
                INSERT INTO __production (${Object.keys(productionData).join(', ')})
                VALUES (${Object.keys(productionData).map((_, i) => `$${i + 1}`).join(', ')})
                RETURNING *
            `;
            
            const productionResult = await pool.query(productionQuery, Object.values(productionData));
            const production = productionResult.rows[0];
            
            // Save dynamic fields if any
            if (dynamicFields && Object.keys(dynamicFields).length > 0) {
                await this.saveDynamicFields(production.id, dynamicFields);
            }
            
            console.log(`✅ Production created with ID: ${production.id}`);
            return production;
            
        } catch (error) {
            console.error('❌ Error creating production:', error);
            throw error;
        }
    }
    
    static async update(id, data) {
        try {
            // Ensure table exists
            await TableAutoCreator.ensureTableExists('production');
            
            // Ensure all columns exist for the data we're about to save
            await TableAutoCreator.ensureColumnsExist('production', data);
            
            // Separate dynamic fields from regular data
            const { dynamicFields, ...productionData } = data;
            
            // Update production record
            const updateFields = Object.keys(productionData);
            const updateQuery = `
                UPDATE __production 
                SET ${updateFields.map((field, i) => `${field} = $${i + 1}`).join(', ')}, 
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = $${updateFields.length + 1}
                RETURNING *
            `;
            
            const productionResult = await pool.query(updateQuery, [...Object.values(productionData), id]);
            const production = productionResult.rows[0];
            
            // Update dynamic fields if any
            if (dynamicFields && Object.keys(dynamicFields).length > 0) {
                await this.saveDynamicFields(id, dynamicFields);
            }
            
            console.log(`✅ Production updated with ID: ${id}`);
            return production;
            
        } catch (error) {
            console.error('❌ Error updating production:', error);
            throw error;
        }
    }
    
    static async findById(id) {
        try {
            const productionResult = await pool.query('SELECT * FROM __production WHERE id = $1', [id]);
            
            if (productionResult.rows.length === 0) {
                return null;
            }
            
            const production = productionResult.rows[0];
            
            // Load dynamic fields
            production.dynamicFields = await this.loadDynamicFields(id);
            
            return production;
            
        } catch (error) {
            console.error('❌ Error finding production:', error);
            throw error;
        }
    }
    
    static async findAll(limit = 100, offset = 0) {
        try {
            const productionsResult = await pool.query(
                'SELECT * FROM __production ORDER BY created_at DESC LIMIT $1 OFFSET $2', 
                [limit, offset]
            );
            
            return productionsResult.rows;
            
        } catch (error) {
            console.error('❌ Error finding productions:', error);
            throw error;
        }
    }
    
    static async delete(id) {
        try {
            // Delete dynamic fields first
            await this.deleteDynamicFields(id);
            
            // Delete production record
            const result = await pool.query('DELETE FROM __production WHERE id = $1 RETURNING *', [id]);
            
            console.log(`✅ Production deleted with ID: ${id}`);
            return result.rows[0];
            
        } catch (error) {
            console.error('❌ Error deleting production:', error);
            throw error;
        }
    }
    
    // Dynamic fields management
    static async saveDynamicFields(productionId, dynamicFields) {
        try {
            for (const [fieldId, value] of Object.entries(dynamicFields)) {
                // Get field definition
                const fieldResult = await pool.query(
                    'SELECT id FROM form_fields WHERE entity_type = $1 AND field_id = $2',
                    ['production', fieldId]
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
                    `, ['production', productionId, fieldDbId, value]);
                }
            }
        } catch (error) {
            console.error('❌ Error saving dynamic fields:', error);
        }
    }
    
    static async loadDynamicFields(productionId) {
        try {
            const result = await pool.query(`
                SELECT ff.field_id, ffv.field_value
                FROM form_fields ff
                LEFT JOIN form_field_values ffv ON ff.id = ffv.field_id 
                    AND ffv.entity_type = 'production' 
                    AND ffv.entity_id = $1
                WHERE ff.entity_type = 'production' AND ff.is_active = true
            `, [productionId]);
            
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
    
    static async deleteDynamicFields(productionId) {
        try {
            await pool.query(
                'DELETE FROM form_field_values WHERE entity_type = $1 AND entity_id = $2',
                ['production', productionId]
            );
        } catch (error) {
            console.error('❌ Error deleting dynamic fields:', error);
        }
    }
}

module.exports = ProductionService;
