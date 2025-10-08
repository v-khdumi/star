const pool = require('../config/database');

class TableAutoCreator {
    
    // Auto-create table if it doesn't exist
    static async ensureTableExists(entityType) {
        try {
            const tableName = `__${entityType}`;
            
            // Check if table exists
            const tableExists = await pool.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_schema = 'public' 
                    AND table_name = $1
                )
            `, [tableName]);
            
            if (!tableExists.rows[0].exists) {
                console.log(`🔧 Auto-creating table: ${tableName}`);
                
                // Create table based on entity type
                const createQuery = this.getCreateTableQuery(entityType);
                await pool.query(createQuery);
                
                console.log(`✅ Table ${tableName} created successfully`);
                return true;
            }
            
            return false; // Table already existed
            
        } catch (error) {
            console.error(`❌ Error ensuring table exists for ${entityType}:`, error);
            throw error;
        }
    }
    
    // Get CREATE TABLE query for specific entity type
    static getCreateTableQuery(entityType) {
        const baseColumns = `
            id SERIAL PRIMARY KEY,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            last_edit_user_id INTEGER,
            last_edit_date VARCHAR(50)
        `;
        
        switch (entityType) {
            case 'person':
                return `
                    CREATE TABLE __person (
                        ${baseColumns},
                        first_name VARCHAR(255),
                        last_name VARCHAR(255),
                        dates VARCHAR(100),
                        qualifier VARCHAR(255),
                        country_id INTEGER,
                        biography TEXT,
                        biography_en TEXT,
                        actor BOOLEAN DEFAULT FALSE,
                        code VARCHAR(100)
                    )
                `;
                
            case 'production':
                return `
                    CREATE TABLE __production (
                        ${baseColumns},
                        reference VARCHAR(255),
                        language_id INTEGER,
                        title VARCHAR(255),
                        title_ro VARCHAR(255),
                        title_en VARCHAR(255),
                        name_original VARCHAR(255),
                        name_ro VARCHAR(255),
                        category_id INTEGER,
                        genre_id INTEGER,
                        type_id INTEGER,
                        premiere_date VARCHAR(50),
                        premiere_year INTEGER,
                        premiere_month INTEGER,
                        show_date BOOLEAN DEFAULT FALSE,
                        institution_id INTEGER,
                        work_id INTEGER,
                        parent_id INTEGER,
                        rank INTEGER,
                        acts VARCHAR(50),
                        hours INTEGER,
                        minutes INTEGER,
                        notes TEXT,
                        notes_en TEXT,
                        description TEXT,
                        description_en TEXT,
                        work_ids VARCHAR(255)
                    )
                `;
                
            case 'work':
                return `
                    CREATE TABLE __work (
                        ${baseColumns},
                        name_original VARCHAR(255),
                        name_ro VARCHAR(255),
                        country_id INTEGER,
                        category_id INTEGER,
                        description TEXT,
                        description_en TEXT,
                        short_desc TEXT,
                        short_desc_en TEXT,
                        code VARCHAR(100)
                    )
                `;
                
            case 'institution':
                return `
                    CREATE TABLE __institution (
                        ${baseColumns},
                        code VARCHAR(100),
                        name VARCHAR(255),
                        name_en VARCHAR(255),
                        type_id BIGINT,
                        county VARCHAR(100),
                        city VARCHAR(100),
                        postal_code VARCHAR(20),
                        address TEXT,
                        telephone VARCHAR(50),
                        fax VARCHAR(50),
                        email VARCHAR(255),
                        website VARCHAR(255),
                        narrative TEXT,
                        narrative_en TEXT,
                        location TEXT,
                        founded_year INTEGER,
                        description TEXT,
                        director VARCHAR(255),
                        capacity INTEGER,
                        wikipedia_url TEXT,
                        image_url TEXT,
                        social_media TEXT,
                        facebook_url TEXT,
                        instagram_url TEXT,
                        youtube_url TEXT,
                        awards TEXT,
                        history TEXT,
                        notable_productions TEXT,
                        activities TEXT,
                        achievements TEXT,
                        digital_library_url TEXT
                    )
                `;
                
            case 'users':
                return `
                    CREATE TABLE __users (
                        ${baseColumns},
                        email VARCHAR(255) UNIQUE NOT NULL,
                        password VARCHAR(255) NOT NULL,
                        first_name VARCHAR(100),
                        last_name VARCHAR(100),
                        role VARCHAR(50) DEFAULT 'viewer',
                        status VARCHAR(20) DEFAULT 'active',
                        language VARCHAR(10) DEFAULT 'ro',
                        theme VARCHAR(20) DEFAULT 'auto',
                        last_access TIMESTAMP,
                        last_page VARCHAR(255),
                        provider VARCHAR(50) DEFAULT 'default',
                        external_identifier VARCHAR(255),
                        auth_data JSONB,
                        email_notifications BOOLEAN DEFAULT TRUE
                    )
                `;
                
            case 'roles':
                return `
                    CREATE TABLE __roles (
                        ${baseColumns},
                        name VARCHAR(100) NOT NULL,
                        description TEXT,
                        admin_access BOOLEAN DEFAULT FALSE,
                        app_access BOOLEAN DEFAULT TRUE,
                        permissions JSONB DEFAULT '{}',
                        ip_access TEXT,
                        enforce_tfa BOOLEAN DEFAULT FALSE
                    )
                `;
                
            default:
                throw new Error(`Unknown entity type: ${entityType}`);
        }
    }
      // Auto-add missing columns when saving (ONLY for explicitly allowed columns)
    static async ensureColumnsExist(entityType, data, options = {}) {
        try {
            // If this is a search operation, skip auto-creation entirely
            if (options.isSearchOperation) {
                console.log(`🔍 Skipping auto-column creation for search operation on ${entityType}`);
                return false;
            }
            
            const tableName = `__${entityType}`;
            
            // Get existing columns
            const existingColumns = await pool.query(`
                SELECT column_name, data_type 
                FROM information_schema.columns 
                WHERE table_name = $1 AND table_schema = 'public'
            `, [tableName]);
            
            const existingColumnNames = existingColumns.rows.map(col => col.column_name);
            const dataKeys = Object.keys(data);
            
            // Define allowed columns for each entity type to prevent unwanted auto-creation
            const allowedColumns = this.getAllowedColumns(entityType);
            
            // Find missing columns (only from allowed list)
            const missingColumns = dataKeys.filter(key => 
                !existingColumnNames.includes(key) && 
                key !== 'dynamicFields' && 
                key !== 'id' &&
                allowedColumns.includes(key) // Only allow pre-approved columns
            );
            
            // Log filtered columns that were rejected
            const rejectedColumns = dataKeys.filter(key => 
                !existingColumnNames.includes(key) && 
                key !== 'dynamicFields' && 
                key !== 'id' &&
                !allowedColumns.includes(key)
            );
            
            if (rejectedColumns.length > 0) {
                console.log(`⚠️ Rejected auto-creation of columns for ${tableName}: ${rejectedColumns.join(', ')}`);
            }
            
            // Add missing columns (only approved ones)
            for (const column of missingColumns) {
                console.log(`🔧 Adding approved missing column: ${tableName}.${column}`);
                
                // Determine column type based on data
                const value = data[column];
                let columnType = 'TEXT'; // Default
                
                if (typeof value === 'number') {
                    columnType = Number.isInteger(value) ? 'INTEGER' : 'DECIMAL';
                } else if (typeof value === 'boolean') {
                    columnType = 'BOOLEAN';
                } else if (typeof value === 'string' && value.length < 255) {
                    columnType = 'VARCHAR(255)';
                }
                
                await pool.query(`
                    ALTER TABLE ${tableName} 
                    ADD COLUMN "${column}" ${columnType}
                `);
                
                console.log(`✅ Approved column added: ${column} (${columnType})`);
            }
            
            return missingColumns.length > 0;
            
        } catch (error) {
            console.error(`❌ Error ensuring columns exist for ${entityType}:`, error);
            throw error;
        }
    }
    
    // Define allowed columns for each entity type to prevent auto-creation of unwanted fields
    static getAllowedColumns(entityType) {
        const commonColumns = [
            'created_at', 'updated_at', 'last_edit_user_id', 'last_edit_date', 'is_active'
        ];
        
        switch (entityType) {
            case 'person':
                return [
                    ...commonColumns,
                    'first_name', 'last_name', 'other_names', 'birth_date', 'death_date',
                    'birth_place', 'death_place', 'birth_year', 'death_year', 'nationality',
                    'profession', 'qualification', 'qualifier', 'dates', 'biography', 'description',
                    'description_en', 'awards', 'education', 'career_highlights',
                    'image_url', 'wikipedia_url', 'imdb_url', 'cinemagia_url', 'digital_library_url',
                    'countries_of_activity', 'actor', 'achievements', 'bibliography', 'code',
                    'institution_id', 'sex'
                ];
            
            case 'work':
                return [
                    ...commonColumns,
                    'title', 'title_ro', 'title_en', 'name_ro', 'name_original', 'slug',
                    'description', 'synopsis', 'genre', 'category_id', 'language', 'original_language',
                    'author', 'translator', 'is_translation', 'original_title',
                    'year_written', 'publication_year', 'publication_place', 'premiere_year',
                    'first_performed_date', 'acts_count', 'number_of_acts', 'actsCount', 'acts',
                    'awards', 'bibliography', 'program_notes', 'adaptations', 'critical_analysis',
                    'image_url', 'image', 'wikipedia_url', 'website_url', 'jstor_url', 'youtube_url',
                    'podcast_url', 'academia_url', 'institution_id'
                ];
            
            case 'production':
                return [
                    ...commonColumns,
                    'title', 'name_ro', 'production_type', 'genre', 'premiere_date', 'end_date',
                    'venue', 'director', 'synopsis', 'description', 'season', 'status',
                    'image_url', 'image', 'institution_id', 'works'
                ];
            
            case 'institution':
                return [
                    ...commonColumns,
                    'name', 'short_name', 'type', 'country', 'city', 'address', 'phone', 'email',
                    'website', 'description', 'description_en', 'founding_year', 'founding_date',
                    'image_url', 'image', 'wikipedia_url', 'special_programs'
                ];
            
            default:
                console.log(`⚠️ Unknown entity type: ${entityType}, using common columns only`);
                return commonColumns;
        }
    }
}

module.exports = TableAutoCreator;
