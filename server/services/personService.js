const pool = require('../config/database');
const TableAutoCreator = require('../utils/tableAutoCreator');

class PersonService {
      static async create(data, options = {}) {
        try {
            // Ensure __person table exists
            await TableAutoCreator.ensureTableExists('person');
            
            // Ensure all columns exist for the data we're about to save
            // Pass through search operation flag to prevent auto-creation during searches
            await TableAutoCreator.ensureColumnsExist('person', data, options);
            
            // Check for duplicates unless forceDuplicateCreation is true
            if (!data.forceDuplicateCreation && data.first_name && data.last_name) {
                console.log('🔍 Checking for person duplicates...');
                
                const duplicateQuery = `
                    SELECT p.*, c.name as country_name
                    FROM __person p
                    LEFT JOIN __country c ON p.country_id = c.id
                    WHERE p.first_name ILIKE $1 AND p.last_name ILIKE $2
                `;
                
                const duplicateResult = await pool.query(duplicateQuery, [data.first_name, data.last_name]);
                
                if (duplicateResult.rows.length > 0) {
                    // Build dates string for comparison
                    let datesStringForCheck = '';
                    if (data.birth_year && data.death_year) {
                        datesStringForCheck = `${data.birth_year} - ${data.death_year}`;
                    } else if (data.birth_year) {
                        datesStringForCheck = `${data.birth_year} - `;
                    } else if (data.birth_date && data.death_date) {
                        const birthYear = new Date(data.birth_date).getFullYear();
                        const deathYear = new Date(data.death_date).getFullYear();
                        datesStringForCheck = `${birthYear} - ${deathYear}`;
                    } else if (data.birth_date) {
                        const birthYear = new Date(data.birth_date).getFullYear();
                        datesStringForCheck = `${birthYear} - `;
                    }
                    
                    // Check for contextual matches
                    const potentialDuplicates = duplicateResult.rows.filter(existing => {
                        const sameOrSimilarDates = existing.dates && datesStringForCheck && 
                            (existing.dates === datesStringForCheck || 
                             existing.dates.includes(data.birth_year) || 
                             datesStringForCheck.includes(existing.dates.split(' - ')[0]));
                        
                        const sameProfession = existing.qualifier && (data.profession || data.qualification) &&
                            existing.qualifier.toLowerCase().includes((data.profession || data.qualification).toLowerCase());
                        
                        const sameCountry = existing.country_id && data.country_id &&
                            existing.country_id === data.country_id;
                        
                        return sameOrSimilarDates || sameProfession || sameCountry;
                    });
                    
                    if (potentialDuplicates.length > 0) {
                        const error = new Error('Possible duplicate person detected');
                        error.duplicates = potentialDuplicates.map(dup => ({
                            id: dup.id,
                            name: `${dup.first_name} ${dup.last_name}`,
                            dates: dup.dates,
                            profession: dup.qualifier,
                            country: dup.country_name,
                            biography: dup.biography ? dup.biography.substring(0, 100) + '...' : null
                        }));
                        throw error;
                    }
                }
            }
              
            // Separate dynamic fields from regular data and exclude id
            const { dynamicFields, id, forceDuplicateCreation, ...personData } = data;
            
            // Insert person record (without ID to let PostgreSQL auto-generate)
            const personQuery = `
                INSERT INTO __person (${Object.keys(personData).join(', ')})
                VALUES (${Object.keys(personData).map((_, i) => `$${i + 1}`).join(', ')})
                RETURNING *
            `;
            
            const personResult = await pool.query(personQuery, Object.values(personData));
            const person = personResult.rows[0];
            
            // Save dynamic fields if any
            if (dynamicFields && Object.keys(dynamicFields).length > 0) {
                await this.saveDynamicFields(person.id, dynamicFields);
            }
            
            console.log(`✅ Person created with ID: ${person.id}`);
            return person;
            
        } catch (error) {
            console.error('❌ Error creating person:', error);
            throw error;
        }
    }
      static async update(id, data, options = {}) {
        try {            // Ensure table exists
            await TableAutoCreator.ensureTableExists('person');
            
            // Ensure all columns exist for the data we're about to save
            // Pass through search operation flag to prevent auto-creation during searches
            await TableAutoCreator.ensureColumnsExist('person', data, options);
            
            // Separate dynamic fields from regular data
            const { dynamicFields, ...personData } = data;
            
            // 🔧 FIX: Sync name_ro to name for backward compatibility
            if (personData.name_ro && personData.name_ro !== personData.name) {
                personData.name = personData.name_ro;
                console.log('🔄 Auto-synced name_ro to name for backward compatibility');
            }
            
            // Update person record
            const updateFields = Object.keys(personData);
            const updateQuery = `
                UPDATE __person 
                SET ${updateFields.map((field, i) => `${field} = $${i + 1}`).join(', ')}, 
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = $${updateFields.length + 1}
                RETURNING *
            `;
            
            const personResult = await pool.query(updateQuery, [...Object.values(personData), id]);
            const person = personResult.rows[0];
            
            // Update dynamic fields if any
            if (dynamicFields && Object.keys(dynamicFields).length > 0) {
                await this.saveDynamicFields(id, dynamicFields);
            }
            
            console.log(`✅ Person updated with ID: ${id}`);
            return person;
            
        } catch (error) {
            console.error('❌ Error updating person:', error);
            throw error;
        }
    }
    
    static async findById(id) {
        try {
            const personResult = await pool.query('SELECT * FROM __person WHERE id = $1', [id]);
            
            if (personResult.rows.length === 0) {
                return null;
            }
            
            const person = personResult.rows[0];
            
            // Load dynamic fields
            person.dynamicFields = await this.loadDynamicFields(id);
            
            return person;
            
        } catch (error) {
            console.error('❌ Error finding person:', error);
            throw error;
        }
    }
      static async findAll(limit = 100, offset = 0) {
        try {
            const personsResult = await pool.query(
                'SELECT * FROM __person ORDER BY id DESC LIMIT $1 OFFSET $2', 
                [limit, offset]
            );
            
            return personsResult.rows;
            
        } catch (error) {
            console.error('❌ Error finding persons:', error);
            throw error;
        }
    }
    
    static async delete(id) {
        try {
            // Delete dynamic fields first
            await this.deleteDynamicFields(id);
            
            // Delete person record
            const result = await pool.query('DELETE FROM __person WHERE id = $1 RETURNING *', [id]);
            
            console.log(`✅ Person deleted with ID: ${id}`);
            return result.rows[0];
            
        } catch (error) {
            console.error('❌ Error deleting person:', error);
            throw error;
        }
    }
    
    // Dynamic fields management
    static async saveDynamicFields(personId, dynamicFields) {
        try {
            for (const [fieldId, value] of Object.entries(dynamicFields)) {
                // Get field definition
                const fieldResult = await pool.query(
                    'SELECT id FROM form_fields WHERE entity_type = $1 AND field_id = $2',
                    ['person', fieldId]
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
                    `, ['person', personId, fieldDbId, value]);
                }
            }
        } catch (error) {
            console.error('❌ Error saving dynamic fields:', error);
        }
    }
    
    static async loadDynamicFields(personId) {
        try {
            const result = await pool.query(`
                SELECT ff.field_id, ffv.field_value
                FROM form_fields ff
                LEFT JOIN form_field_values ffv ON ff.id = ffv.field_id 
                    AND ffv.entity_type = 'person' 
                    AND ffv.entity_id = $1
                WHERE ff.entity_type = 'person' AND ff.is_active = true
            `, [personId]);
            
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
    
    static async deleteDynamicFields(personId) {
        try {
            await pool.query(
                'DELETE FROM form_field_values WHERE entity_type = $1 AND entity_id = $2',
                ['person', personId]
            );
        } catch (error) {
            console.error('❌ Error deleting dynamic fields:', error);
        }
    }
}

module.exports = PersonService;
