const pool = require('../config/database');
const TableAutoCreator = require('../utils/tableAutoCreator');

class InstitutionService {
    
    static async create(data) {
        try {
            // Ensure __institution table exists
            await TableAutoCreator.ensureTableExists('institution');
            
            // Ensure all columns exist for the data we're about to save
            await TableAutoCreator.ensureColumnsExist('institution', data);
            
            // Separate dynamic fields from regular data and exclude id
            const { dynamicFields, id, ...institutionData } = data;
            
            // Insert institution record (without ID to let PostgreSQL auto-generate)
            const institutionQuery = `
                INSERT INTO __institution (${Object.keys(institutionData).join(', ')})
                VALUES (${Object.keys(institutionData).map((_, i) => `$${i + 1}`).join(', ')})
                RETURNING *
            `;
            
            const institutionResult = await pool.query(institutionQuery, Object.values(institutionData));
            const institution = institutionResult.rows[0];
            
            // Save dynamic fields if any
            if (dynamicFields && Object.keys(dynamicFields).length > 0) {
                await this.saveDynamicFields(institution.id, dynamicFields);
            }
            
            console.log(`✅ Institution created with ID: ${institution.id}`);
            return institution;
            
        } catch (error) {
            console.error('❌ Error creating institution:', error);
            throw error;
        }
    }
    
    static async update(id, data) {
        try {
            // Ensure all columns exist for the data we're about to save
            await TableAutoCreator.ensureColumnsExist('institution', data);
            
            // Separate dynamic fields from regular data
            const { dynamicFields, id: _, ...institutionData } = data;
            
            if (Object.keys(institutionData).length > 0) {
                const updateQuery = `
                    UPDATE __institution 
                    SET ${Object.keys(institutionData).map((key, i) => `${key} = $${i + 1}`).join(', ')}
                    WHERE id = $${Object.keys(institutionData).length + 1}
                    RETURNING *
                `;
                
                const result = await pool.query(updateQuery, [...Object.values(institutionData), id]);
                
                if (result.rows.length === 0) {
                    return null;
                }
                
                const institution = result.rows[0];
                
                // Update dynamic fields if any
                if (dynamicFields && Object.keys(dynamicFields).length > 0) {
                    await this.updateDynamicFields(institution.id, dynamicFields);
                }
                
                console.log(`✅ Institution updated with ID: ${institution.id}`);
                return institution;
            }
            
            // If no regular data, just handle dynamic fields
            if (dynamicFields && Object.keys(dynamicFields).length > 0) {
                await this.updateDynamicFields(id, dynamicFields);
            }
            
            return await this.findById(id);
            
        } catch (error) {
            console.error('❌ Error updating institution:', error);
            throw error;
        }
    }
    
    static async findById(id) {
        try {
            const institutionQuery = 'SELECT * FROM __institution WHERE id = $1';
            const result = await pool.query(institutionQuery, [id]);
            
            if (result.rows.length === 0) {
                return null;
            }
            
            const institution = result.rows[0];
            
            // Load dynamic fields
            institution.dynamicFields = await this.loadDynamicFields(institution.id);
            
            return institution;
        } catch (error) {
            console.error('❌ Error finding institution:', error);
            throw error;
        }
    }
    
    static async findAll(limit = 100, offset = 0) {
        try {
            const query = `
                SELECT * FROM __institution 
                ORDER BY id DESC
                LIMIT $1 OFFSET $2
            `;
            const result = await pool.query(query, [limit, offset]);
            
            // Load dynamic fields for each institution
            for (let institution of result.rows) {
                institution.dynamicFields = await this.loadDynamicFields(institution.id);
            }
            
            return result.rows;
        } catch (error) {
            console.error('❌ Error finding institutions:', error);
            throw error;
        }
    }
    
    static async delete(id) {
        try {
            // Delete dynamic fields first
            await this.deleteDynamicFields(id);
            
            // Delete the institution
            const query = 'DELETE FROM __institution WHERE id = $1 RETURNING *';
            const result = await pool.query(query, [id]);
            
            if (result.rows.length === 0) {
                return null;
            }
            
            console.log(`✅ Institution deleted with ID: ${id}`);
            return result.rows[0];
        } catch (error) {
            console.error('❌ Error deleting institution:', error);
            throw error;
        }
    }
    
    static async saveDynamicFields(institutionId, dynamicFields) {
        try {
            for (const [fieldName, value] of Object.entries(dynamicFields)) {
                // Check if field exists in form_fields for institution entity
                const fieldQuery = 'SELECT id FROM form_fields WHERE entity_type = $1 AND field_name = $2';
                let fieldResult = await pool.query(fieldQuery, ['institution', fieldName]);
                
                let fieldId;
                if (fieldResult.rows.length === 0) {
                    // Create the field if it doesn't exist
                    const createFieldQuery = `
                        INSERT INTO form_fields (entity_type, field_name, field_label, field_type, is_required, display_order)
                        VALUES ($1, $2, $3, $4, $5, $6)
                        RETURNING id
                    `;
                    const newFieldResult = await pool.query(createFieldQuery, [
                        'institution',
                        fieldName,
                        fieldName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                        'text',
                        false,
                        999
                    ]);
                    fieldId = newFieldResult.rows[0].id;
                } else {
                    fieldId = fieldResult.rows[0].id;
                }
                
                // Save or update the field value
                const valueQuery = `
                    INSERT INTO form_field_values (entity_type, entity_id, field_id, field_value)
                    VALUES ($1, $2, $3, $4)
                    ON CONFLICT (entity_type, entity_id, field_id) 
                    DO UPDATE SET field_value = EXCLUDED.field_value, updated_at = CURRENT_TIMESTAMP
                `;
                await pool.query(valueQuery, ['institution', institutionId, fieldId, value]);
            }
        } catch (error) {
            console.error('❌ Error saving dynamic fields:', error);
        }
    }
    
    static async updateDynamicFields(institutionId, dynamicFields) {
        return await this.saveDynamicFields(institutionId, dynamicFields);
    }
    
    static async loadDynamicFields(institutionId) {
        try {
            const query = `
                SELECT ff.field_name, ffv.field_value
                FROM form_field_values ffv
                JOIN form_fields ff ON ffv.field_id = ff.id
                WHERE ffv.entity_type = 'institution' AND ffv.entity_id = $1
            `;
            const result = await pool.query(query, [institutionId]);
            
            const dynamicFields = {};
            result.rows.forEach(row => {
                dynamicFields[row.field_name] = row.field_value;
            });
            
            return dynamicFields;
        } catch (error) {
            console.error('❌ Error loading dynamic fields:', error);
            return {};
        }
    }
    
    static async deleteDynamicFields(institutionId) {
        try {
            const query = 'DELETE FROM form_field_values WHERE entity_type = $1 AND entity_id = $2';
            await pool.query(query, ['institution', institutionId]);
        } catch (error) {
            console.error('❌ Error deleting dynamic fields:', error);
        }
    }
}

module.exports = InstitutionService;
