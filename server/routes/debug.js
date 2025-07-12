// Verificare rapidă tabele - să adaug la routes existente
const express = require('express');
const pool = require('../config/database');

const router = express.Router();

// Rută temporară pentru verificarea tabelelor
router.get('/check-tables', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    
    console.log('🔍 Tabelele disponibile:');
    result.rows.forEach(row => {
      console.log(`   - ${row.table_name}`);
    });
    
    res.json({
      success: true,
      tables: result.rows.map(row => row.table_name)
    });
  } catch (error) {
    console.error('Eroare la verificarea tabelelor:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
