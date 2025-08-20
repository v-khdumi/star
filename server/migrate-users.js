const pool = require('./config/database');
const bcrypt = require('bcryptjs');

async function migrateUsersAndSetupTables() {
    console.log('🔄 Migrarea utilizatorilor și configurarea tabelelor...\n');
    
    try {
        // 1. Check and create __users table
        console.log('📋 Verificând tabelul __users...');
        
        try {
            const usersCheck = await pool.query(`
                SELECT column_name, data_type 
                FROM information_schema.columns 
                WHERE table_name = '__users' 
                AND table_schema = 'public'
                ORDER BY ordinal_position
            `);
            
            if (usersCheck.rows.length === 0) {
                console.log('🔧 Creez tabelul __users...');
                
                await pool.query(`
                    CREATE TABLE __users (
                        id SERIAL PRIMARY KEY,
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
                        email_notifications BOOLEAN DEFAULT TRUE,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                `);
                
                console.log('✅ Tabelul __users a fost creat');
            } else {
                console.log('✅ Tabelul __users există deja');
            }
            
        } catch (error) {
            console.error('❌ Eroare la crearea tabelului __users:', error.message);
            throw error;
        }
        
        // 2. Check directus_users and migrate data
        console.log('\n📋 Verificând tabelul directus_users...');
        
        try {
            const directusUsers = await pool.query('SELECT * FROM directus_users LIMIT 10');
            console.log(`📊 Găsite ${directusUsers.rows.length} utilizatori în directus_users`);
            
            if (directusUsers.rows.length > 0) {
                console.log('🔄 Migrând utilizatorii în __users...');
                
                for (const user of directusUsers.rows) {
                    // Check if user already exists in __users
                    const existingUser = await pool.query('SELECT id FROM __users WHERE email = $1', [user.email]);
                    
                    if (existingUser.rows.length === 0) {
                        await pool.query(`
                            INSERT INTO __users (
                                email, password, first_name, last_name, 
                                role, status, language, last_access
                            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                        `, [
                            user.email,
                            user.password || await bcrypt.hash('temp123', 12), // Temporary password if none exists
                            user.first_name,
                            user.last_name,
                            user.role || 'viewer',
                            user.status || 'active',
                            user.language || 'ro',
                            user.last_access
                        ]);
                        
                        console.log(`  ✅ Migrat utilizator: ${user.email}`);
                    } else {
                        console.log(`  ⚠️ Utilizator deja există: ${user.email}`);
                    }
                }
            }
            
        } catch (error) {
            if (error.code === '42P01') { // Table does not exist
                console.log('⚠️ Tabelul directus_users nu există');
            } else {
                console.log('❌ Eroare la verificarea directus_users:', error.message);
            }
        }
        
        // 3. Add default admin user if none exists
        console.log('\n🔧 Verificând utilizatorul admin default...');
        
        const adminCount = await pool.query('SELECT COUNT(*) FROM __users WHERE role = $1', ['admin']);
        
        if (parseInt(adminCount.rows[0].count) === 0) {
            console.log('🆕 Creez utilizatorul admin default...');
            
            const hashedPassword = await bcrypt.hash('admin123', 12);
            
            await pool.query(`
                INSERT INTO __users (
                    email, password, first_name, last_name, role, status
                ) VALUES ($1, $2, $3, $4, $5, $6)
            `, [
                'admin@star.com',
                hashedPassword,
                'System',
                'Administrator',
                'admin',
                'active'
            ]);
            
            console.log('✅ Admin default creat: admin@star.com / admin123');
        } else {
            console.log('✅ Admin user există deja');
        }
        
        // 4. Show final users status
        console.log('\n📊 Status final utilizatori:');
        const allUsers = await pool.query(`
            SELECT id, email, first_name, last_name, role, status 
            FROM __users 
            ORDER BY created_at DESC
        `);
        
        console.log('__users:');
        allUsers.rows.forEach(user => {
            console.log(`  - ${user.email} (${user.first_name} ${user.last_name}) - ${user.role}`);
        });
        
        console.log(`\nTotal utilizatori: ${allUsers.rows.length}`);
        console.log('\n✅ Migrarea utilizatorilor completată cu succes!');
        
    } catch (error) {
        console.error('❌ Eroare în procesul de migrare:', error);
        process.exit(1);
    }
    
    process.exit(0);
}

migrateUsersAndSetupTables();
