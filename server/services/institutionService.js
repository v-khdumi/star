const pool = require('../config/database');
const TableAutoCreator = require('../utils/tableAutoCreator');

class InstitutionService {
    
    // Helper method to map frontend field names to database column names
    static mapFieldNames(data) {
        const mappedData = { ...data };
        
        // Map website_url to website (DB uses 'website')
        if (mappedData.website_url !== undefined && !mappedData.website) {
            mappedData.website = mappedData.website_url;
            delete mappedData.website_url;
        }
        
        // Map phone to telephone if telephone doesn't exist
        // Note: DB has both 'phone' and 'telephone', prefer phone
        
        // Map type to type_id if it's a string name
        if (mappedData.type && typeof mappedData.type === 'string' && !mappedData.type_id) {
            // Keep as type string field, DB has both type_id and type columns
            console.log(`📋 Institution type: ${mappedData.type}`);
        }
        
        return mappedData;
    }
    
    static async create(data, options = {}) {
        try {
            // Ensure __institution table exists
            await TableAutoCreator.ensureTableExists('institution');
            
            // Map frontend field names to database column names
            const mappedData = this.mapFieldNames(data);
            
            // Ensure all columns exist for the data we're about to save
            // Pass through search operation flag to prevent auto-creation during searches
            await TableAutoCreator.ensureColumnsExist('institution', mappedData, options);
            
            // Check for duplicates unless forceDuplicateCreation is true
            if (!mappedData.forceDuplicateCreation && mappedData.name) {
                console.log('🔍 Checking for institution duplicates...');
                
                const duplicateQuery = `
                    SELECT i.*, it.name as type_name
                    FROM __institution i
                    LEFT JOIN __institution_type it ON i.type_id = it.id
                    WHERE LOWER(i.name) = LOWER($1)
                `;
                
                const duplicateResult = await pool.query(duplicateQuery, [mappedData.name.trim()]);
                
                if (duplicateResult.rows.length > 0) {
                    // Check for contextual matches
                    const potentialDuplicates = duplicateResult.rows.filter(existing => {
                        const sameCity = existing.city && mappedData.city && 
                            existing.city.toLowerCase() === mappedData.city.toLowerCase();
                        
                        const sameCounty = existing.county && mappedData.county && 
                            existing.county.toLowerCase() === mappedData.county.toLowerCase();
                        
                        const sameAddress = existing.address && mappedData.address && 
                            existing.address.toLowerCase().includes(mappedData.address.toLowerCase());
                        
                        return sameCity || sameCounty || sameAddress;
                    });
                    
                    if (potentialDuplicates.length > 0) {
                        const error = new Error('Possible duplicate institution detected');
                        error.duplicates = potentialDuplicates.map(dup => ({
                            id: dup.id,
                            name: dup.name,
                            type: dup.type_name,
                            city: dup.city,
                            county: dup.county,
                            address: dup.address,
                            description: dup.description ? dup.description.substring(0, 100) + '...' : null
                        }));
                        throw error;                    }
                }
            }
            
            // Separate dynamic fields from regular data and exclude id and frontend-only fields
            const { 
                dynamicFields, 
                id, 
                forceDuplicateCreation,
                // Frontend-only fields (DO NOT send to database)
                imageSourceType,
                selectedGalleryImageId,
                profileImageFromGallery,
                ...institutionData 
            } = mappedData;
            
            // Clean data: convert empty strings to null for database compatibility
            const cleanedData = {};
            for (const [key, value] of Object.entries(institutionData)) {
                // Convert empty strings to null (PostgreSQL doesn't accept '' for INTEGER fields)
                if (value === '' || value === null || value === undefined) {
                    cleanedData[key] = null;
                } else {
                    cleanedData[key] = value;
                }
            }
            
            // Remove null values for cleaner INSERT (let database use defaults)
            const finalData = {};
            for (const [key, value] of Object.entries(cleanedData)) {
                if (value !== null) {
                    finalData[key] = value;
                }
            }
            
            // If no columns to insert, throw error
            if (Object.keys(finalData).length === 0) {
                throw new Error('No valid data provided for institution creation');
            }
            
            // Insert institution record (without ID to let PostgreSQL auto-generate)
            const institutionQuery = `
                INSERT INTO __institution (${Object.keys(finalData).join(', ')})
                VALUES (${Object.keys(finalData).map((_, i) => `$${i + 1}`).join(', ')})
                RETURNING *
            `;
            
            console.log('📝 Inserting institution with fields:', Object.keys(finalData));
            
            const institutionResult = await pool.query(institutionQuery, Object.values(finalData));
            const institution = institutionResult.rows[0];
            
            // Save dynamic fields if any
            if (dynamicFields && Object.keys(dynamicFields).length > 0) {
                await this.saveDynamicFields(institution.id, dynamicFields);
            }
            
            console.log(`✅ Institution created with ID: ${institution.id}`);
            return institution;
            
        } catch (error) {
            console.error('❌ Error creating institution:', error);
            console.error('❌ Error details:', {
                message: error.message,
                code: error.code,
                detail: error.detail,
                table: error.table,
                column: error.column,
                constraint: error.constraint
            });            throw error;
        }
    }
    static async update(id, data, options = {}) {
        try {
            // Map frontend field names to database column names first
            const mappedData = this.mapFieldNames(data);
            
            // Ensure all columns exist for the data we're about to save
            // Pass through search operation flag to prevent auto-creation during searches
            await TableAutoCreator.ensureColumnsExist('institution', mappedData, options);
            
            // Separate dynamic fields from regular data and exclude frontend-only fields
            const { 
                dynamicFields, 
                id: _, 
                forceDuplicateCreation,
                imageSourceType,
                selectedGalleryImageId,
                profileImageFromGallery,
                ...rawInstitutionData 
            } = mappedData;
              // Clean data: convert empty strings to null, skip undefined
            const institutionData = {};
            for (const [key, value] of Object.entries(rawInstitutionData)) {
                if (value === undefined) {
                    continue;
                }
                if (value === '') {
                    institutionData[key] = null;
                } else {
                    institutionData[key] = value;
                }
            }
            
            // 🔧 FIX: Sync name_ro to name for backward compatibility
            if (institutionData.name_ro && institutionData.name_ro !== institutionData.name) {
                institutionData.name = institutionData.name_ro;
                console.log('🔄 Auto-synced name_ro to name for backward compatibility');
            }
            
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
      static async findAll(limit = 100, offset = 0, imageFilter = null) {
        try {
            let query = `
                SELECT i.*, 
                       CASE 
                           WHEN EXISTS (
                               SELECT 1 FROM __images img 
                               WHERE img.institution_id = i.id 
                               AND img.image_data IS NOT NULL 
                               AND img.image_data != ''
                           ) THEN true 
                           ELSE false 
                       END as has_images,
                       (
                           SELECT COUNT(*) FROM __images img 
                           WHERE img.institution_id = i.id 
                           AND img.image_data IS NOT NULL 
                           AND img.image_data != ''
                       ) as image_count
                FROM __institution i
            `;
            
            const conditions = [];
            const params = [];
            let paramCount = 1;
            
            // Add image filter if specified
            if (imageFilter === 'with-images') {
                conditions.push(`EXISTS (
                    SELECT 1 FROM __images img 
                    WHERE img.institution_id = i.id 
                    AND img.image_data IS NOT NULL 
                    AND img.image_data != ''
                )`);
            } else if (imageFilter === 'without-images') {
                conditions.push(`NOT EXISTS (
                    SELECT 1 FROM __images img 
                    WHERE img.institution_id = i.id 
                    AND img.image_data IS NOT NULL 
                    AND img.image_data != ''
                )`);
            }
            
            if (conditions.length > 0) {
                query += ' WHERE ' + conditions.join(' AND ');
            }
            
            query += ` ORDER BY i.id DESC LIMIT $${paramCount++} OFFSET $${paramCount}`;
            params.push(limit, offset);
            
            const result = await pool.query(query, params);
            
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
            for (const [fieldId, value] of Object.entries(dynamicFields)) {
                // Get field definition
                const fieldResult = await pool.query(
                    'SELECT id FROM form_fields WHERE entity_type = $1 AND field_id = $2',
                    ['institution', fieldId]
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
                    `, ['institution', institutionId, fieldDbId, value]);
                }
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
                SELECT ff.field_id, ffv.field_value
                FROM form_field_values ffv
                JOIN form_fields ff ON ffv.field_id = ff.id
                WHERE ffv.entity_type = 'institution' AND ffv.entity_id = $1
            `;
            const result = await pool.query(query, [institutionId]);
            
            const dynamicFields = {};
            result.rows.forEach(row => {
                dynamicFields[row.field_id] = row.field_value;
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
