const pool = require('../config/database');
const TableAutoCreator = require('../utils/tableAutoCreator');

class WorkService {
      static async create(data, options = {}) {
        try {
            // Ensure __work table exists
            await TableAutoCreator.ensureTableExists('work');
            
            // Ensure all columns exist for the data we're about to save
            // Pass through search operation flag to prevent auto-creation during searches
            await TableAutoCreator.ensureColumnsExist('work', data, options);
            
            // Check for duplicates unless forceDuplicateCreation is true
            if (!data.forceDuplicateCreation && data.name_ro) {
                console.log('🔍 Checking for work duplicates...');
                
                let duplicateQuery = `
                    SELECT w.id, w.name_ro, w.name_original, w.genre, w.language, 
                           w.year_written, w.publication_year, w.publication_place,
                           wc.name as category_name
                    FROM __work w
                    LEFT JOIN __work_category wc ON w.category_id = wc.id
                    WHERE LOWER(w.name_ro) = LOWER($1)
                `;
                
                const queryParams = [data.name_ro.trim()];
                let paramIndex = 2;
                
                if (data.name_original) {
                    duplicateQuery += ` OR LOWER(w.name_original) = LOWER($${paramIndex})`;
                    queryParams.push(data.name_original.trim());
                    paramIndex++;
                }
                
                duplicateQuery += ` LIMIT 5`;
                
                const duplicateResult = await pool.query(duplicateQuery, queryParams);
                
                if (duplicateResult.rows.length > 0) {
                    const duplicates = duplicateResult.rows.map(duplicate => {
                        let score = 40; // Base score for title match
                        let reasons = ['Titlu identic'];
                        
                        if (duplicate.name_original && data.name_original && 
                            duplicate.name_original.toLowerCase() === data.name_original.toLowerCase()) {
                            score += 35;
                            reasons.push('Titlu original identic');
                        }
                        
                        const duplicateYear = duplicate.year_written || duplicate.publication_year;
                        const newYear = data.year_written || data.publication_year;
                        if (duplicateYear && newYear && duplicateYear === newYear) {
                            score += 15;
                            reasons.push(`An identic (${duplicateYear})`);
                        }
                        
                        if (duplicate.genre && data.genre && 
                            duplicate.genre.toLowerCase() === data.genre.toLowerCase()) {
                            score += 10;
                            reasons.push(`Gen identic (${duplicate.genre})`);
                        }
                        
                        return {
                            id: duplicate.id,
                            title: duplicate.name_ro,
                            originalTitle: duplicate.name_original,
                            genre: duplicate.genre,
                            year: duplicateYear,
                            category: duplicate.category_name,
                            score,
                            reasons,
                            similarity_score: score
                        };
                    });
                    
                    const significantDuplicates = duplicates.filter(d => d.similarity_score >= 50);
                    
                    if (significantDuplicates.length > 0) {
                        const error = new Error('Duplicate work detected');
                        error.duplicates = significantDuplicates;
                        error.duplicate_warning = {
                            message: `S-au găsit ${significantDuplicates.length} lucrări similare în baza de date.`,
                            duplicates: significantDuplicates,
                            similarity_threshold: 50
                        };
                        throw error;
                    }
                }
            }
            
            // Separate dynamic fields from regular data and exclude id
            const { dynamicFields, id, forceDuplicateCreation, ...workData } = data;
            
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
      static async update(id, data, options = {}) {
        try {            // Ensure all columns exist for the data we're about to save
            // Pass through search operation flag to prevent auto-creation during searches
            await TableAutoCreator.ensureColumnsExist('work', data, options);
            
            // Separate dynamic fields from regular data
            const { dynamicFields, id: _, ...workData } = data;
            
            // 🔧 FIX: Sync name_ro to name for backward compatibility
            if (workData.name_ro && workData.name_ro !== workData.name) {
                workData.name = workData.name_ro;
                console.log('🔄 Auto-synced name_ro to name for backward compatibility');
            }
            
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