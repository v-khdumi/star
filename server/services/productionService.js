const pool = require('../config/database');
const TableAutoCreator = require('../utils/tableAutoCreator');

class ProductionService {
    
    // Helper method to map text values to lookup table IDs
    static async mapLookupValues(data) {
        const mappedData = { ...data };
        
        console.log('🔍 mapLookupValues input:', {
            production_type: data.production_type,
            production_type_type: typeof data.production_type,
            genre: data.genre,
            genre_type: typeof data.genre,
            language: data.language,
            language_type: typeof data.language
        });
        
        // Helper to check if value is a valid numeric ID
        const isNumericId = (val) => {
            if (val === null || val === undefined || val === '') return false;
            const num = Number(val);
            return !isNaN(num) && Number.isInteger(num) && num > 0;
        };
        
        // Map production_type to type_id
        if (data.production_type) {
            if (isNumericId(data.production_type)) {
                // It's a numeric ID - use directly as type_id
                mappedData.type_id = parseInt(data.production_type, 10);
                console.log(`✅ production_type is numeric ID: ${mappedData.type_id}`);
            } else if (typeof data.production_type === 'string' && data.production_type.trim()) {
                // It's a string name - look up the ID
                try {
                    const result = await pool.query(
                        'SELECT id FROM __production_type WHERE LOWER(name) = LOWER($1)',
                        [data.production_type.trim()]
                    );
                    if (result.rows.length > 0) {
                        mappedData.type_id = result.rows[0].id;
                        console.log(`✅ Mapped production_type "${data.production_type}" to type_id ${mappedData.type_id}`);
                    } else {
                        console.warn(`⚠️ No match found for production_type: "${data.production_type}"`);
                    }
                } catch (err) {
                    console.warn('⚠️ Could not map production_type:', err.message);
                }
            }
        }
        
        // Map genre to genre_id
        if (data.genre) {
            if (isNumericId(data.genre)) {
                // It's a numeric ID - use directly as genre_id
                mappedData.genre_id = parseInt(data.genre, 10);
                console.log(`✅ genre is numeric ID: ${mappedData.genre_id}`);
            } else if (typeof data.genre === 'string' && data.genre.trim()) {
                // It's a string name - look up the ID
                try {
                    const result = await pool.query(
                        'SELECT id FROM __production_genre WHERE LOWER(name) = LOWER($1)',
                        [data.genre.trim()]
                    );
                    if (result.rows.length > 0) {
                        mappedData.genre_id = result.rows[0].id;
                        console.log(`✅ Mapped genre "${data.genre}" to genre_id ${mappedData.genre_id}`);
                    } else {
                        console.warn(`⚠️ No match found for genre: "${data.genre}"`);
                    }
                } catch (err) {
                    console.warn('⚠️ Could not map genre:', err.message);
                }
            }
        }
        
        // Map language to language_id
        if (data.language) {
            if (isNumericId(data.language)) {
                // It's a numeric ID - use directly as language_id
                mappedData.language_id = parseInt(data.language, 10);
                console.log(`✅ language is numeric ID: ${mappedData.language_id}`);
            } else if (typeof data.language === 'string' && data.language.trim()) {
                // It's a string name - look up the ID
                try {
                    const result = await pool.query(
                        'SELECT id FROM __language WHERE LOWER(name) = LOWER($1)',
                        [data.language.trim()]
                    );
                    if (result.rows.length > 0) {
                        mappedData.language_id = result.rows[0].id;
                        console.log(`✅ Mapped language "${data.language}" to language_id ${mappedData.language_id}`);
                    } else {
                        console.warn(`⚠️ No match found for language: "${data.language}"`);
                    }
                } catch (err) {
                    console.warn('⚠️ Could not map language:', err.message);
                }
            }
        }
        
        console.log('🔍 mapLookupValues output:', {
            type_id: mappedData.type_id,
            genre_id: mappedData.genre_id,
            language_id: mappedData.language_id
        });
        
        // IMPORTANT: Remove text fields if we successfully mapped to IDs
        // This prevents confusion and ensures the ID fields are used
        if (mappedData.type_id) {
            delete mappedData.production_type; // Remove text field, use type_id
            delete mappedData.type; // Also remove the shorter alias
        }
        if (mappedData.genre_id) {
            delete mappedData.genre; // Remove text field, use genre_id
        }
        if (mappedData.language_id) {
            delete mappedData.language; // Remove text field, use language_id
        }
        
        // Map frontend field names to database column names
        // year_premiere -> premiere_year
        if (mappedData.year_premiere !== undefined) {
            mappedData.premiere_year = mappedData.year_premiere;
            delete mappedData.year_premiere;
            console.log(`✅ Mapped year_premiere to premiere_year: ${mappedData.premiere_year}`);
        }
        
        // month_premiere -> premiere_month
        if (mappedData.month_premiere !== undefined) {
            mappedData.premiere_month = mappedData.month_premiere;
            delete mappedData.month_premiere;
            console.log(`✅ Mapped month_premiere to premiere_month: ${mappedData.premiere_month}`);
        }
        
        // institution_name -> we need to look up institution_id
        if (mappedData.institution_name && !mappedData.institution_id) {
            try {
                const result = await pool.query(
                    'SELECT id FROM __institution WHERE LOWER(name) = LOWER($1)',
                    [mappedData.institution_name.trim()]
                );
                if (result.rows.length > 0) {
                    mappedData.institution_id = result.rows[0].id;
                    console.log(`✅ Mapped institution_name "${mappedData.institution_name}" to institution_id ${mappedData.institution_id}`);
                }
            } catch (err) {
                console.warn('⚠️ Could not map institution_name:', err.message);
            }
            delete mappedData.institution_name;
        }
        
        // cast_text -> cast (text field for basic cast info)
        if (mappedData.cast_text !== undefined) {
            mappedData.cast = mappedData.cast_text;
            delete mappedData.cast_text;
        }
        
        // technical_crew -> we can store in notes or a dedicated field
        if (mappedData.technical_crew !== undefined) {
            // Append to notes if exists, or create new
            if (mappedData.technical_crew.trim()) {
                const techCrewNote = `Echipa tehnică: ${mappedData.technical_crew}`;
                mappedData.notes = mappedData.notes ? `${mappedData.notes}\n\n${techCrewNote}` : techCrewNote;
            }
            delete mappedData.technical_crew;
        }
        
        // reviews_press -> append to notes
        if (mappedData.reviews_press !== undefined) {
            if (mappedData.reviews_press.trim()) {
                const reviewsNote = `Recenzii: ${mappedData.reviews_press}`;
                mappedData.notes = mappedData.notes ? `${mappedData.notes}\n\n${reviewsNote}` : reviewsNote;
            }
            delete mappedData.reviews_press;
        }
        
        // subtitle -> can go to description or a subtitle field if exists
        if (mappedData.subtitle !== undefined) {
            if (mappedData.subtitle.trim() && !mappedData.description) {
                mappedData.description = mappedData.subtitle;
            }
            delete mappedData.subtitle;
        }
        
        // Map URL fields
        if (mappedData.website_url !== undefined && !mappedData.website) {
            mappedData.website = mappedData.website_url;
            delete mappedData.website_url;
        }
        if (mappedData.facebook_url !== undefined && !mappedData.facebook) {
            mappedData.facebook = mappedData.facebook_url;
            delete mappedData.facebook_url;
        }
        if (mappedData.instagram_url !== undefined && !mappedData.instagram) {
            mappedData.instagram = mappedData.instagram_url;
            delete mappedData.instagram_url;
        }
        if (mappedData.youtube_url !== undefined && !mappedData.youtube) {
            mappedData.youtube = mappedData.youtube_url;
            delete mappedData.youtube_url;
        }
        if (mappedData.video_url !== undefined && !mappedData.trailer_url) {
            mappedData.trailer_url = mappedData.video_url;
            delete mappedData.video_url;
        }
        
        return mappedData;
    }
    
    static async create(data, options = {}) {
        try {
            // Ensure __production table exists
            await TableAutoCreator.ensureTableExists('production');
            
            // Map text values to lookup IDs before processing
            const mappedData = await this.mapLookupValues(data);
            
            // Ensure all columns exist for the data we're about to save
            // Pass through search operation flag to prevent auto-creation during searches
            await TableAutoCreator.ensureColumnsExist('production', mappedData, options);
            
            // Separate dynamic fields from regular data and exclude id and frontend-only fields
            const { 
                dynamicFields, 
                id, 
                forceDuplicateCreation,
                // Frontend-only fields (DO NOT send to database)
                imageSourceType,
                selectedGalleryImageId,
                profileImageFromGallery,
                works = null, // Extract works array for separate handling
                ...productionData 
            } = mappedData;
            
            // Clean data: convert empty strings to null for database compatibility
            const cleanedProductionData = {};
            for (const [key, value] of Object.entries(productionData)) {
                // Convert empty strings to null (PostgreSQL doesn't accept '' for INTEGER fields)
                if (value === '' || value === null || value === undefined) {
                    cleanedProductionData[key] = null;
                } else {
                    cleanedProductionData[key] = value;
                }
            }
            
            // Remove null values for cleaner INSERT
            const finalData = {};
            for (const [key, value] of Object.entries(cleanedProductionData)) {
                if (value !== null) {
                    finalData[key] = value;
                }
            }
            
            // If no columns to insert, throw error
            if (Object.keys(finalData).length === 0) {
                throw new Error('No valid data provided for production creation');
            }
            
            // Insert production record (without ID to let PostgreSQL auto-generate)
            const productionQuery = `
                INSERT INTO __production (${Object.keys(finalData).join(', ')})
                VALUES (${Object.keys(finalData).map((_, i) => `$${i + 1}`).join(', ')})
                RETURNING *
            `;
            
            console.log('📝 Inserting production with fields:', Object.keys(finalData));
            
            const productionResult = await pool.query(productionQuery, Object.values(finalData));
            const production = productionResult.rows[0];
            
            // Save dynamic fields if any
            if (dynamicFields && Object.keys(dynamicFields).length > 0) {
                await this.saveDynamicFields(production.id, dynamicFields);
            }
            
            // Save works associations if provided
            if (works !== null && Array.isArray(works) && works.length > 0) {
                await this.saveProductionWorks(production.id, works);
            }
            
            console.log(`✅ Production created with ID: ${production.id}`);
            return production;
            
        } catch (error) {
            console.error('❌ Error creating production:', error);
            console.error('❌ Error details:', {
                message: error.message,
                code: error.code,
                detail: error.detail,
                table: error.table,
                column: error.column,
                constraint: error.constraint
            });
            throw error;
        }    }static async update(id, data, options = {}) {
        try {
            // Input validation
            if (!id) {
                throw new Error('Production ID is required');
            }
            if (!data || typeof data !== 'object') {
                throw new Error('Production data is required and must be an object');
            }
            
            console.log('🔍 ProductionService.update called with:', { id, dataKeys: Object.keys(data) });
            
            // Map text values to lookup IDs before processing
            const mappedData = await this.mapLookupValues(data);
            
            // Ensure table exists
            await TableAutoCreator.ensureTableExists('production');
            
            // Ensure all columns exist for the data we're about to save
            // Pass through search operation flag to prevent auto-creation during searches
            await TableAutoCreator.ensureColumnsExist('production', mappedData, options);
            
            // Separate dynamic fields from regular data - with defensive handling
            // Also exclude frontend-only fields and special array fields
            const { 
                dynamicFields = null, 
                id: _,
                forceDuplicateCreation,
                imageSourceType,
                selectedGalleryImageId,
                profileImageFromGallery,
                works = null, // Extract works array for separate handling
                ...rawProductionData 
            } = mappedData || {};
              // Clean data: convert empty strings to null, skip undefined
            const productionData = {};
            for (const [key, value] of Object.entries(rawProductionData)) {
                if (value === undefined) {
                    continue;
                }
                if (value === '') {
                    productionData[key] = null;
                } else {
                    productionData[key] = value;
                }
            }
            
            // 🔧 FIX: Sync title_ro to title for backward compatibility
            if (productionData.title_ro && productionData.title_ro !== productionData.title) {
                productionData.title = productionData.title_ro;
                console.log('🔄 Auto-synced title_ro to title for backward compatibility');
            }
            
            // Debug logging
            console.log('🔍 Debug - original data:', data);
            console.log('🔍 Debug - mappedData:', mappedData);
            console.log('🔍 Debug - productionData keys:', Object.keys(productionData || {}));
            console.log('🔍 Debug - dynamicFields:', dynamicFields);
            console.log('🔍 Debug - dynamicFields keys:', dynamicFields ? Object.keys(dynamicFields) : 'none');
            
            // Create updateFields array with defensive check
            const fieldsToUpdate = Object.keys(productionData || {});
            console.log('🔍 Debug - fieldsToUpdate:', fieldsToUpdate);
            
            // Check if there are fields to update
            if (fieldsToUpdate.length === 0) {
                console.log('⚠️ No regular fields to update, only handling dynamic fields');
                // Only handle dynamic fields if any exist
                if (dynamicFields && Object.keys(dynamicFields).length > 0) {
                    await this.saveDynamicFields(id, dynamicFields);
                }
                
                // Return the existing production record
                const existingResult = await pool.query('SELECT * FROM __production WHERE id = $1', [id]);
                return existingResult.rows[0];
            }
            
            // Update production record
            const updateQuery = `
                UPDATE __production 
                SET ${fieldsToUpdate.map((field, i) => `${field} = $${i + 1}`).join(', ')}
                WHERE id = $${fieldsToUpdate.length + 1}
                RETURNING *
            `;
            
            const productionResult = await pool.query(updateQuery, [...Object.values(productionData), id]);
            const production = productionResult.rows[0];
            
            // Update dynamic fields if any
            if (dynamicFields && Object.keys(dynamicFields).length > 0) {
                await this.saveDynamicFields(id, dynamicFields);
            }
            
            // Update works associations if provided
            if (works !== null && Array.isArray(works)) {
                await this.saveProductionWorks(id, works);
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
            // Enhanced query with JOINs to lookup tables for type, genre, language
            const productionResult = await pool.query(`
                SELECT 
                    p.*,
                    pt.name as production_type_name,
                    pg.name as genre_name,
                    lang.name as language_name,
                    pc.name as category_name,
                    i.name as institution_name,
                    i.city as institution_city
                FROM __production p
                LEFT JOIN __production_type pt ON p.type_id = pt.id
                LEFT JOIN __production_genre pg ON p.genre_id = pg.id
                LEFT JOIN __language lang ON p.language_id = lang.id
                LEFT JOIN __production_category pc ON p.category_id = pc.id
                LEFT JOIN __institution i ON p.institution_id = i.id
                WHERE p.id = $1
            `, [id]);
            
            if (productionResult.rows.length === 0) {
                return null;
            }
            
            const production = productionResult.rows[0];
            
            // Map lookup names to the expected fields if the direct fields are empty
            // Priority: direct field > lookup name
            production.production_type = production.production_type || production.production_type_name || '';
            production.genre = production.genre || production.genre_name || '';
            production.language = production.language || production.language_name || '';
            production.category = production.category || production.category_name || '';
            
            // Add institution info as nested object for easier access
            if (production.institution_id) {
                production.institution = {
                    id: production.institution_id,
                    name: production.institution_name || '',
                    city: production.institution_city || ''
                };
            }
            
            // Calculate duration from hours and minutes if duration is not set
            if (!production.duration && (production.hours || production.minutes)) {
                const hours = production.hours || 0;
                const minutes = production.minutes || 0;
                if (hours > 0 && minutes > 0) {
                    production.duration = `${hours}h ${minutes}min`;
                } else if (hours > 0) {
                    production.duration = `${hours}h`;
                } else if (minutes > 0) {
                    production.duration = `${minutes}min`;
                }
            }
            
            // Load dynamic fields
            production.dynamicFields = await this.loadDynamicFields(id);
            
            // Load associated works
            production.works = await this.loadProductionWorks(id);
            
            console.log('📦 Production loaded with lookup values:', {
                id: production.id,
                title: production.title,
                production_type: production.production_type,
                genre: production.genre,
                language: production.language,
                duration: production.duration,
                works_count: production.works?.length || 0
            });
            
            return production;
            
        } catch (error) {
            console.error('❌ Error finding production:', error);
            throw error;
        }
    }
      static async findAll(limit = 100, offset = 0, imageFilter = null) {
        try {
            let query = `
                SELECT p.*, 
                       CASE 
                           WHEN EXISTS (
                               SELECT 1 FROM __images i 
                               WHERE i.production_id = p.id 
                               AND i.image_data IS NOT NULL 
                               AND i.image_data != ''
                           ) THEN true 
                           ELSE false 
                       END as has_images,
                       (
                           SELECT COUNT(*) FROM __images i 
                           WHERE i.production_id = p.id 
                           AND i.image_data IS NOT NULL 
                           AND i.image_data != ''
                       ) as image_count
                FROM __production p
            `;
            
            const conditions = [];
            const params = [];
            let paramCount = 1;
            
            // Add image filter if specified
            if (imageFilter === 'with-images') {
                conditions.push(`EXISTS (
                    SELECT 1 FROM __images i 
                    WHERE i.production_id = p.id 
                    AND i.image_data IS NOT NULL 
                    AND i.image_data != ''
                )`);
            } else if (imageFilter === 'without-images') {
                conditions.push(`NOT EXISTS (
                    SELECT 1 FROM __images i 
                    WHERE i.production_id = p.id 
                    AND i.image_data IS NOT NULL 
                    AND i.image_data != ''
                )`);
            }
            
            if (conditions.length > 0) {
                query += ' WHERE ' + conditions.join(' AND ');
            }
            
            query += ` ORDER BY p.id DESC LIMIT $${paramCount++} OFFSET $${paramCount}`;
            params.push(limit, offset);
            
            const productionsResult = await pool.query(query, params);
            
            return productionsResult.rows;
            
        } catch (error) {
            console.error('❌ Error finding productions:', error);
            throw error;
        }
    }
      static async delete(id) {
        try {
            console.log(`🗑️ Deleting production with ID: ${id}`);
            
            // Delete all related data first to avoid foreign key constraints
            const client = await pool.connect();
            
            try {
                await client.query('BEGIN');
                
                // Delete dynamic fields
                await client.query('DELETE FROM form_field_values WHERE entity_type = $1 AND entity_id = $2', ['production', id]);
                console.log('✅ Deleted dynamic fields');
                
                // Delete bibliography entries
                await client.query('DELETE FROM __production_bibliography WHERE production_id = $1', [id]);
                console.log('✅ Deleted bibliography entries');
                
                // Delete gallery images references (keep image files)
                await client.query('DELETE FROM __production_image WHERE production_id = $1', [id]);
                console.log('✅ Deleted gallery images');
                
                // Delete performances (team credits)
                await client.query('DELETE FROM __performance WHERE production_id = $1', [id]);
                console.log('✅ Deleted performances/credits');
                
                // Delete cast entries
                await client.query('DELETE FROM __cast WHERE production_id = $1', [id]);
                console.log('✅ Deleted cast entries');
                
                // Delete work associations
                await client.query('DELETE FROM __production_work WHERE production_id = $1', [id]);
                console.log('✅ Deleted work associations');
                
                // Delete representation dates
                await client.query('DELETE FROM __representation WHERE production_id = $1', [id]);
                console.log('✅ Deleted representations');
                
                // Finally, delete the production itself
                const result = await client.query('DELETE FROM __production WHERE id = $1 RETURNING *', [id]);
                
                await client.query('COMMIT');
                console.log(`✅ Production deleted successfully with ID: ${id}`);
                
                return result.rows[0];
                
            } catch (error) {
                await client.query('ROLLBACK');
                throw error;
            } finally {
                client.release();
            }
            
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
                            field_value = EXCLUDED.field_value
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
    
    // Save production-work associations
    static async saveProductionWorks(productionId, workIds) {
        try {
            console.log(`📚 Saving works for production ${productionId}:`, workIds);
            
            // Delete existing associations
            await pool.query('DELETE FROM __production_work WHERE production_id = $1', [productionId]);
            
            // Insert new associations
            if (Array.isArray(workIds) && workIds.length > 0) {
                for (let i = 0; i < workIds.length; i++) {
                    const workId = parseInt(workIds[i], 10);
                    if (!isNaN(workId) && workId > 0) {
                        await pool.query(`
                            INSERT INTO __production_work (production_id, work_id, rank)
                            VALUES ($1, $2, $3)
                            ON CONFLICT (production_id, work_id) DO UPDATE SET rank = $3
                        `, [productionId, workId, i + 1]);
                    }
                }
                console.log(`✅ Saved ${workIds.length} work associations for production ${productionId}`);
            } else {
                console.log(`ℹ️ No works to save for production ${productionId}`);
            }
            
            // Also update the legacy work_id field with the first work (for backward compatibility)
            if (Array.isArray(workIds) && workIds.length > 0) {
                const firstWorkId = parseInt(workIds[0], 10);
                if (!isNaN(firstWorkId) && firstWorkId > 0) {
                    await pool.query(
                        'UPDATE __production SET work_id = $1 WHERE id = $2',
                        [firstWorkId, productionId]
                    );
                    console.log(`🔄 Updated legacy work_id to ${firstWorkId} for backward compatibility`);
                }
            }
            
        } catch (error) {
            console.error('❌ Error saving production works:', error);
            // Don't throw - this is a non-critical operation
        }
    }
    
    // Load production-work associations
    static async loadProductionWorks(productionId) {
        try {
            const result = await pool.query(`
                SELECT pw.work_id, pw.rank, w.name_ro, w.name_original, w.id
                FROM __production_work pw
                LEFT JOIN __work w ON pw.work_id = w.id
                WHERE pw.production_id = $1
                ORDER BY pw.rank ASC, pw.id ASC
            `, [productionId]);
            
            // Return array of work IDs for form compatibility
            return result.rows.map(row => row.work_id);
        } catch (error) {
            console.error('❌ Error loading production works:', error);
            return [];
        }
    }
}

module.exports = ProductionService;
