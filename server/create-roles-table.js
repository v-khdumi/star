const pool = require('./config/database');

async function createRolesTable() {
    console.log('🔄 Creating __roles table and migrating data...\n');
    
    try {
        // Create __roles table
        console.log('📋 Creating __roles table...');
        await pool.query(`
            CREATE TABLE IF NOT EXISTS __roles (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                description TEXT,
                permissions JSONB DEFAULT '{}',
                admin_access BOOLEAN DEFAULT FALSE,
                enforce_tfa BOOLEAN DEFAULT FALSE,
                ip_access TEXT,
                app_access BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ __roles table created');
        
        // Check if directus_roles has data
        const directusRoles = await pool.query('SELECT * FROM directus_roles');
        console.log(`📊 Found ${directusRoles.rows.length} roles in directus_roles`);
        
        if (directusRoles.rows.length === 0) {
            // Add default roles
            console.log('🔧 Adding default roles...');
            const defaultRoles = [
                { name: 'Administrator', description: 'Full system access', admin_access: true, permissions: '{"all": true}' },
                { name: 'Editor', description: 'Content editing access', admin_access: false, permissions: '{"create": true, "read": true, "update": true, "delete": false}' },
                { name: 'Viewer', description: 'Read-only access', admin_access: false, permissions: '{"create": false, "read": true, "update": false, "delete": false}' }
            ];
            
            for (const role of defaultRoles) {
                await pool.query(`
                    INSERT INTO __roles (name, description, admin_access, permissions)
                    VALUES ($1, $2, $3, $4)
                `, [role.name, role.description, role.admin_access, role.permissions]);
                console.log(`  ✅ Added role: ${role.name}`);
            }
        } else {
            // Migrate from directus_roles
            console.log('🔄 Migrating roles from directus_roles...');
            for (const role of directusRoles.rows) {
                await pool.query(`
                    INSERT INTO __roles (id, name, description, admin_access, enforce_tfa, ip_access, app_access)
                    VALUES ($1, $2, $3, $4, $5, $6, $7)
                    ON CONFLICT (id) DO UPDATE SET
                        name = EXCLUDED.name,
                        description = EXCLUDED.description,
                        admin_access = EXCLUDED.admin_access,
                        enforce_tfa = EXCLUDED.enforce_tfa,
                        ip_access = EXCLUDED.ip_access,
                        app_access = EXCLUDED.app_access
                `, [
                    role.id,
                    role.name || `Role ${role.id}`,
                    role.description,
                    role.admin_access || false,
                    role.enforce_tfa || false,
                    role.ip_access,
                    role.app_access !== false
                ]);
                console.log(`  ✅ Migrated role: ${role.name || role.id}`);
            }
        }
        
        // Show final results
        const finalRoles = await pool.query('SELECT id, name, description, admin_access FROM __roles ORDER BY id');
        console.log('\n📊 Final roles in __roles:');
        finalRoles.rows.forEach(role => {
            console.log(`  - ${role.id}: ${role.name} (${role.admin_access ? 'Admin' : 'Regular'})`);
        });
        
        console.log('\n✅ Roles table setup completed successfully!');
        
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
    process.exit(0);
}

createRolesTable();
