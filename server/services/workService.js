const pool = require('../config/database');
const TableAutoCreator = require('../utils/tableAutoCreator');

class WorkService {
    
    // Helper method to map frontend field names to database column names
    static mapFieldNames(data) {
        const mappedData = { ...data };
        
        // Map URL fields (frontend uses _url suffix, DB might use different names)
        if (mappedData.website_url !== undefined && !mappedData.website) {
            mappedData.website = mappedData.website_url;
            delete mappedData.website_url;
        }
        if (mappedData.wikipedia_url !== undefined && !mappedData.wikipedia) {
            mappedData.wikipedia = mappedData.wikipedia_url;
            delete mappedData.wikipedia_url;
        }
        if (mappedData.imdb_url !== undefined && !mappedData.imdb) {
            mappedData.imdb = mappedData.imdb_url;
            delete mappedData.imdb_url;
        }
        if (mappedData.youtube_url !== undefined && !mappedData.youtube) {
            mappedData.youtube = mappedData.youtube_url;
            delete mappedData.youtube_url;
        }
        
        // Map camelCase to snake_case if needed (from frontend that might send camelCase)
        if (mappedData.publicationYear !== undefined && !mappedData.publication_year) {
            mappedData.publication_year = mappedData.publicationYear;
            delete mappedData.publicationYear;
        }
        if (mappedData.publicationPlace !== undefined && !mappedData.publication_place) {
            mappedData.publication_place = mappedData.publicationPlace;
            delete mappedData.publicationPlace;
        }
        if (mappedData.yearWritten !== undefined && !mappedData.year_written) {
            mappedData.year_written = mappedData.yearWritten;
            delete mappedData.yearWritten;
        }
        if (mappedData.originalTitle !== undefined && !mappedData.name_original) {
            mappedData.name_original = mappedData.originalTitle;
            delete mappedData.originalTitle;
        }
        
        // Sync name fields for backward compatibility
        if (mappedData.name_ro && !mappedData.name) {
            mappedData.name = mappedData.name_ro;
        }
        
        return mappedData;
    }
      static async create(data, options = {}) {
        try {
            // Ensure __work table exists
            await TableAutoCreator.ensureTableExists('work');
            
            // Map frontend field names to database column names
            const mappedData = this.mapFieldNames(data);
            
            // Ensure all columns exist for the data we're about to save
            // Pass through search operation flag to prevent auto-creation during searches
            await TableAutoCreator.ensureColumnsExist('work', mappedData, options);
            
            // Check for duplicates unless forceDuplicateCreation is true
            if (!mappedData.forceDuplicateCreation && mappedData.name_ro) {
                console.log('🔍 Checking for work duplicates...');
                
                let duplicateQuery = `
                    SELECT w.id, w.name_ro, w.name_original, w.genre, w.language, 
                           w.year_written, w.publication_year, w.publication_place,
                           wc.name as category_name
                    FROM __work w
                    LEFT JOIN __work_category wc ON w.category_id = wc.id
                    WHERE LOWER(w.name_ro) = LOWER($1)
                `;
                
                const queryParams = [mappedData.name_ro.trim()];
                let paramIndex = 2;
                
                if (mappedData.name_original) {
                    duplicateQuery += ` OR LOWER(w.name_original) = LOWER($${paramIndex})`;
                    queryParams.push(mappedData.name_original.trim());
                    paramIndex++;
                }
                
                duplicateQuery += ` LIMIT 5`;
                
                const duplicateResult = await pool.query(duplicateQuery, queryParams);
                  if (duplicateResult.rows.length > 0) {
                    const duplicates = duplicateResult.rows.map(duplicate => {
                        let score = 40; // Base score for title match
                        let reasons = ['Titlu identic'];
                        
                        if (duplicate.name_original && mappedData.name_original && 
                            duplicate.name_original.toLowerCase() === mappedData.name_original.toLowerCase()) {
                            score += 35;
                            reasons.push('Titlu original identic');
                        }
                        
                        const duplicateYear = duplicate.year_written || duplicate.publication_year;
                        const newYear = mappedData.year_written || mappedData.publication_year;
                        if (duplicateYear && newYear && duplicateYear === newYear) {
                            score += 15;
                            reasons.push(`An identic (${duplicateYear})`);
                        }
                        
                        if (duplicate.genre && mappedData.genre && 
                            duplicate.genre.toLowerCase() === mappedData.genre.toLowerCase()) {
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
                }            }              // Separate dynamic fields from regular data and exclude id + frontend-only fields
            const { 
                dynamicFields, 
                id, 
                forceDuplicateCreation,
                // Frontend-only fields (DO NOT send to database)
                imageSourceType,
                selectedGalleryImageId,
                profileImageFromGallery,
                authors,
                ...workData 
            } = mappedData;

            // Clean data: convert empty strings to null and ensure proper types for database
            const cleanedWorkData = {};
            
            // Fields that should be INTEGER in the database
            const integerFields = [
                'publication_year', 'year_written', 'premiere_year', 'year',
                'acts_count', 'number_of_acts', 'scenes_count', 'category_id',
                'genre_id', 'type_id', 'language_id', 'country_id', 'institution_id'
            ];
            
            for (const [key, value] of Object.entries(workData)) {
                // Convert empty strings to null (PostgreSQL doesn't accept '' for INTEGER fields)
                if (value === undefined) { continue; } if (value === '' || value === null) {
                    cleanedWorkData[key] = null;
                } else if (integerFields.includes(key)) {
                    // Convert year/integer fields to proper integers
                    // Handle case where value might be "1985" or "1985-01-01"
                    let intValue = value;
                    if (typeof value === 'string') {
                        // Extract year from date string if present (e.g., "1985-01-01" -> 1985)
                        if (value.includes('-')) {
                            intValue = value.split('-')[0];
                        }
                        intValue = parseInt(intValue, 10);
                    }
                    cleanedWorkData[key] = isNaN(intValue) ? null : intValue;
                } else {
                    cleanedWorkData[key] = value;
                }
            }
            
            // Insert work record (without ID to let PostgreSQL auto-generate via sequence)
            const workQuery = `
                INSERT INTO __work (${Object.keys(cleanedWorkData).join(', ')})
                VALUES (${Object.keys(cleanedWorkData).map((_, i) => `$${i + 1}`).join(', ')})
                RETURNING *
            `;
            
            const workResult = await pool.query(workQuery, Object.values(cleanedWorkData));
            const work = workResult.rows[0];
            
            console.log('✅ Work created with auto-generated ID:', work?.id)
            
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
        try {
            // Map frontend field names to database column names
            const mappedData = this.mapFieldNames(data);
            
            // Ensure all columns exist for the data we're about to save
            // Pass through search operation flag to prevent auto-creation during searches
            await TableAutoCreator.ensureColumnsExist('work', mappedData, options);
              // Separate dynamic fields from regular data and exclude frontend-only fields
            const { 
                dynamicFields, 
                id: _, 
                forceDuplicateCreation,
                // Frontend-only fields (DO NOT send to database)
                imageSourceType,
                selectedGalleryImageId,
                profileImageFromGallery,
                authors,
                ...workData 
            } = mappedData;              // 🔧 FIX: Sync name_ro to name for backward compatibility
            if (workData.name_ro && workData.name_ro !== workData.name) {
                workData.name = workData.name_ro;
                console.log('🔄 Auto-synced name_ro to name for backward compatibility');
            }
            
            // Clean data: convert empty strings to null and ensure proper types for database
            const cleanedWorkData = {};
            
            // Fields that should be INTEGER in the database
            const integerFields = [
                'publication_year', 'year_written', 'premiere_year', 'year',
                'acts_count', 'number_of_acts', 'scenes_count', 'category_id',
                'genre_id', 'type_id', 'language_id', 'country_id', 'institution_id'
            ];
            
            for (const [key, value] of Object.entries(workData)) {
                // Convert empty strings to null (PostgreSQL doesn't accept '' for INTEGER fields)
                if (value === undefined) { continue; } if (value === '' || value === null) {
                    cleanedWorkData[key] = null;
                } else if (integerFields.includes(key)) {
                    // Convert year/integer fields to proper integers
                    // Handle case where value might be "1985" or "1985-01-01"
                    let intValue = value;
                    if (typeof value === 'string') {
                        // Extract year from date string if present (e.g., "1985-01-01" -> 1985)
                        if (value.includes('-')) {
                            intValue = value.split('-')[0];
                        }
                        intValue = parseInt(intValue, 10);
                    }
                    cleanedWorkData[key] = isNaN(intValue) ? null : intValue;
                } else {
                    cleanedWorkData[key] = value;
                }
            }
            
            if (Object.keys(cleanedWorkData).length > 0) {
                const updateQuery = `
                    UPDATE __work 
                    SET ${Object.keys(cleanedWorkData).map((key, i) => `${key} = $${i + 1}`).join(', ')}
                    WHERE id = $${Object.keys(cleanedWorkData).length + 1}
                    RETURNING *
                `;
                
                const result = await pool.query(updateQuery, [...Object.values(cleanedWorkData), id]);
                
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
      static async findAll(limit = 100, offset = 0, imageFilter = null) {
        try {
            let query = `
                SELECT w.*, 
                       CASE 
                           WHEN EXISTS (
                               SELECT 1 FROM __images i 
                               WHERE i.work_id = w.id 
                               AND i.image_data IS NOT NULL 
                               AND i.image_data != ''
                           ) THEN true 
                           ELSE false 
                       END as has_images,
                       (
                           SELECT COUNT(*) FROM __images i 
                           WHERE i.work_id = w.id 
                           AND i.image_data IS NOT NULL 
                           AND i.image_data != ''
                       ) as image_count
                FROM __work w
            `;
            
            const conditions = [];
            const params = [];
            let paramCount = 1;
            
            // Add image filter if specified
            if (imageFilter === 'with-images') {
                conditions.push(`EXISTS (
                    SELECT 1 FROM __images i 
                    WHERE i.work_id = w.id 
                    AND i.image_data IS NOT NULL 
                    AND i.image_data != ''
                )`);
            } else if (imageFilter === 'without-images') {
                conditions.push(`NOT EXISTS (
                    SELECT 1 FROM __images i 
                    WHERE i.work_id = w.id 
                    AND i.image_data IS NOT NULL 
                    AND i.image_data != ''
                )`);
            }
            
            if (conditions.length > 0) {
                query += ' WHERE ' + conditions.join(' AND ');
            }
            
            query += ` ORDER BY w.id DESC LIMIT $${paramCount++} OFFSET $${paramCount}`;
            params.push(limit, offset);
            
            const result = await pool.query(query, params);
            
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
