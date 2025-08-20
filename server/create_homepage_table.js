const pool = require('./config/database');

const createHomepageTable = async () => {
  try {
    console.log('Verificăm dacă tabelul homepage_settings există...');
    
    const checkTable = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'homepage_settings'
      );
    `);
    
    if (checkTable.rows[0].exists) {
      console.log('✅ Tabelul homepage_settings există deja');
      
      // Verificăm structura și afișăm înregistrările existente
      const existingData = await pool.query('SELECT * FROM homepage_settings');
      console.log('📋 Date existente în tabel:');
      console.table(existingData.rows);
      
      await pool.end();
      return;
    }
    
    console.log('📝 Creez tabelul homepage_settings...');
    await pool.query(`
      CREATE TABLE homepage_settings (
        id SERIAL PRIMARY KEY,
        hero_background_image VARCHAR(500) DEFAULT '/assets/images/bg-hero.jpg',
        recent_section_title VARCHAR(200) DEFAULT 'Date noi introduse',
        show_latest_items BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    console.log('📝 Inserez setările default...');
    await pool.query(`
      INSERT INTO homepage_settings (hero_background_image, recent_section_title, show_latest_items)
      VALUES ('/assets/images/bg-hero.jpg', 'Date noi introduse', true);
    `);
    
    console.log('✅ Tabelul homepage_settings a fost creat cu succes!');
    
    // Verificăm că s-a creat corect
    const newData = await pool.query('SELECT * FROM homepage_settings');
    console.log('📋 Setările default inserarte:');
    console.table(newData.rows);
    
  } catch (error) {
    console.error('❌ Eroare la crearea tabelului:', error);
  } finally {
    await pool.end();
  }
};

createHomepageTable().then(() => {
  console.log('✅ Script executat cu succes');
}).catch(error => {
  console.error('❌ Eroare în script:', error);
});
