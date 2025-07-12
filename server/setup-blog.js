const mysql = require('mysql2/promise');
require('dotenv').config({ path: '../.env' });

async function createBlogTables() {
    let connection;
    try {
        console.log('🔄 Conectez la baza de date...');
        
        connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT || 3306
        });

        console.log('✅ Conectat cu succes!');

        // Verifică dacă tabelele există deja
        const [existingTables] = await connection.execute("SHOW TABLES LIKE 'blog_%'");
        if (existingTables.length > 0) {
            console.log('⚠️ Tabelele de blog există deja:');
            existingTables.forEach(table => console.log('  -', Object.values(table)[0]));
            return;
        }

        console.log('📋 Creez tabelele de blog...');

        // Creează tabela blog_categories
        await connection.execute(`
            CREATE TABLE blog_categories (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL UNIQUE,
                slug VARCHAR(255) NOT NULL UNIQUE,
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
        console.log('✅ Tabel blog_categories creat');

        // Creează tabela blog_posts
        await connection.execute(`
            CREATE TABLE blog_posts (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(500) NOT NULL,
                slug VARCHAR(500) NOT NULL UNIQUE,
                content LONGTEXT NOT NULL,
                excerpt TEXT,
                featured_image VARCHAR(500),
                status ENUM('draft', 'published', 'archived') DEFAULT 'draft',
                author_id INT,
                published_at TIMESTAMP NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_status (status),
                INDEX idx_published_at (published_at),
                INDEX idx_author (author_id)
            )
        `);
        console.log('✅ Tabel blog_posts creat');

        // Creează tabela blog_post_categories (many-to-many)
        await connection.execute(`
            CREATE TABLE blog_post_categories (
                id INT AUTO_INCREMENT PRIMARY KEY,
                post_id INT NOT NULL,
                category_id INT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (post_id) REFERENCES blog_posts(id) ON DELETE CASCADE,
                FOREIGN KEY (category_id) REFERENCES blog_categories(id) ON DELETE CASCADE,
                UNIQUE KEY unique_post_category (post_id, category_id)
            )
        `);
        console.log('✅ Tabel blog_post_categories creat');

        // Inserează categorii implicite
        await connection.execute(`
            INSERT INTO blog_categories (name, slug, description) VALUES
            ('General', 'general', 'Articole generale'),
            ('Știri', 'stiri', 'Știri și anunțuri'),
            ('Evenimente', 'evenimente', 'Evenimente și spectacole'),
            ('Patrimoniu', 'patrimoniu', 'Patrimoniul cultural')
        `);
        console.log('✅ Categorii implicite adăugate');

        console.log('\n🎉 Toate tabelele de blog au fost create cu succes!');

    } catch (error) {
        console.error('❌ Eroare la crearea tabelelor:', error.message);
        console.error('Stack:', error.stack);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

createBlogTables();
