// DEBUG GALERIE - investigație directă
const pool = require('./config/database');

async function checkGallery() {
    try {
        console.log('🔍 DEBUG GALERIE - START\n');
        
        // Pas 1: Verifică structura tabelelor
        console.log('📋 TABELELE DISPONIBILE:');
        const tables = await pool.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name LIKE '%image%' OR table_name LIKE '%production%'
            ORDER BY table_name
        `);
        
        tables.rows.forEach(row => {
            console.log('   -', row.table_name);
        });
        
        console.log('\n📊 CÂTE PRODUCȚII AVEM:');
        const prodCount = await pool.query('SELECT COUNT(*) as count FROM __production');
        console.log('   Total producții:', prodCount.rows[0].count);
        
        console.log('\n📸 VERIFICĂ TABEL __production_image:');
        try {
            const imageCount = await pool.query('SELECT COUNT(*) as count FROM __production_image');
            console.log('   Total înregistrări în __production_image:', imageCount.rows[0].count);
            
            // Primele 3 înregistrări
            const samples = await pool.query('SELECT * FROM __production_image LIMIT 3');
            console.log('\n   📋 Primele 3 înregistrări:');
            samples.rows.forEach(row => {
                console.log(`     ID: ${row.id}, production_id: ${row.production_id}, image_id: ${row.image_id}`);
            });
            
        } catch (err) {
            console.log('   ❌ Tabelul __production_image NU EXISTĂ!', err.message);
        }
        
        console.log('\n💾 VERIFICĂ TABEL directus_files:');
        try {
            const filesCount = await pool.query('SELECT COUNT(*) as count FROM directus_files');
            console.log('   Total fișiere în directus_files:', filesCount.rows[0].count);
            
            // Primele 3 fișiere cu date
            const filesSample = await pool.query(`
                SELECT id, filename_download, type, 
                       CASE WHEN data IS NULL THEN 0 ELSE OCTET_LENGTH(data) END as data_size
                FROM directus_files 
                LIMIT 5
            `);
            console.log('\n   📋 Primele 5 fișiere:');
            filesSample.rows.forEach(row => {
                console.log(`     ${row.filename_download}: ${row.data_size} bytes (${row.type})`);
            });
            
        } catch (err) {
            console.log('   ❌ Tabelul directus_files NU EXISTĂ!', err.message);
        }
        
        // Pas 2: Testează endpoint-ul galerie
        console.log('\n🌐 SIMULARE APEL API GALERIE:');
        
        // Ia prima producție
        const firstProd = await pool.query('SELECT id, title_ro FROM __production LIMIT 1');
        if (firstProd.rows.length > 0) {
            const prodId = firstProd.rows[0].id;
            console.log(`   Testez galeria pentru producția ID: ${prodId} - "${firstProd.rows[0].title_ro}"`);
            
            // Simulează query-ul din endpoint
            try {
                const galleryQuery = `
                    SELECT 
                        pi.id,
                        pi.image_id,
                        df.filename_download,
                        df.type,
                        '/api/files/' || pi.image_id as url
                    FROM __production_image pi
                    LEFT JOIN directus_files df ON pi.image_id::text = df.id::text
                    WHERE pi.production_id = $1
                    ORDER BY pi.id
                `;
                
                const galleryResult = await pool.query(galleryQuery, [prodId]);
                console.log(`   ✅ Query executat cu succes. Rezultate: ${galleryResult.rows.length}`);
                
                if (galleryResult.rows.length === 0) {
                    console.log('   ⚠️  NICIO IMAGINE în galeria acestei producții!');
                } else {
                    console.log('\n   📸 Imaginile gasite:');
                    galleryResult.rows.forEach((img, idx) => {
                        console.log(`     ${idx + 1}. ${img.filename_download} (ID: ${img.image_id})`);
                        console.log(`        URL: ${img.url}`);
                    });
                }
                
            } catch (galleryErr) {
                console.log('   ❌ EROARE la executarea query-ului galerie:', galleryErr.message);
            }
        }
        
        console.log('\n✅ DEBUG COMPLET!\n');
        
    } catch (error) {
        console.error('❌ EROARE GLOBALĂ:', error.message);
    }
    
    process.exit(0);
}

checkGallery();
