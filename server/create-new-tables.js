const pool = require('./config/database');

console.log('🚀 Starting simple migration...');

pool.query('SELECT NOW() as time')
  .then(result => {
    console.log('✅ Database connected at:', result.rows[0].time);
    return pool.query("SELECT COUNT(*) FROM directus_users");
  })
  .then(result => {
    console.log('👥 Found', result.rows[0].count, 'users in directus_users');
    return pool.query("SELECT COUNT(*) FROM directus_roles");
  })
  .then(result => {
    console.log('🎭 Found', result.rows[0].count, 'roles in directus_roles');
    
    // Create __roles table
    return pool.query(`
      CREATE TABLE IF NOT EXISTS __roles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        admin_access BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
  })
  .then(() => {
    console.log('✅ __roles table ready');
    
    // Create __users table
    return pool.query(`
      CREATE TABLE IF NOT EXISTS __users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        role UUID REFERENCES __roles(id),
        status VARCHAR(50) DEFAULT 'active',
        institution_id INTEGER,
        last_access TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      )
    `);
  })
  .then(() => {
    console.log('✅ __users table ready');
    console.log('🎯 Tables created successfully! Now migrating data...');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Error:', error.message);
    process.exit(1);
  });
