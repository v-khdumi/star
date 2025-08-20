// Simple test to verify router export
const express = require('express');
const pool = require('../config/database');

const router = express.Router();

// Simple test route
router.get('/test', (req, res) => {
    res.json({ success: true, message: 'Entities routes working!' });
});

// Test database connection
router.get('/test-db', async (req, res) => {
    try {
        const result = await pool.query('SELECT 1 as test');
        res.json({ success: true, message: 'Database connection working!', data: result.rows });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
