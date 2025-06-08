const express = require('express');
const router = express.Router();
const UserAuthority = require('../models/UserAuthority');
const { protect } = require('../middleware/auth');

// Grant authority to user
router.post('/', protect, async (req, res) => {
    try {
        const { userId, authorityId } = req.body;
        
        if (!userId || !authorityId) {
            return res.status(400).json({ 
                success: false, 
                message: 'User ID and Authority ID are required' 
            });
        }

        // Check if relationship already exists
        const existing = await UserAuthority.findByUserAndAuthority(userId, authorityId);
        if (existing) {
            return res.status(409).json({ 
                success: false, 
                message: 'User already has this authority' 
            });
        }

        const userAuthority = await UserAuthority.grantAuthority(userId, authorityId);
        res.status(201).json({ 
            success: true, 
            data: userAuthority,
            message: 'Authority granted successfully'
        });
    } catch (error) {
        console.error('Error granting authority:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Internal server error',
            error: error.message 
        });
    }
});

// Revoke authority from user
router.delete('/:id', protect, async (req, res) => {
    try {
        const { id } = req.params;
        
        const userAuthority = await UserAuthority.findById(id);
        if (!userAuthority) {
            return res.status(404).json({ 
                success: false, 
                message: 'User authority relationship not found' 
            });
        }

        await UserAuthority.delete(id);
        res.json({ 
            success: true, 
            message: 'Authority revoked successfully' 
        });
    } catch (error) {
        console.error('Error revoking authority:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Internal server error',
            error: error.message 
        });
    }
});

// Get all user-authority relationships (with pagination)
router.get('/', protect, async (req, res) => {
    try {
        const { page = 1, limit = 50, userId, authorityId } = req.query;
        const offset = (page - 1) * limit;
          let query = `
            SELECT ua.*, u.username, u.email, a.name as authority_name, a.description as authority_description
            FROM __user_authority ua
            JOIN __user u ON ua.user_id = u.id
            JOIN __authority a ON ua.authority_id = a.id
        `;
        
        const conditions = [];
        const params = [];
        
        if (userId) {
            conditions.push(`ua.user_id = $${params.length + 1}`);
            params.push(userId);
        }
        
        if (authorityId) {
            conditions.push(`ua.authority_id = $${params.length + 1}`);
            params.push(authorityId);
        }
        
        if (conditions.length > 0) {
            query += ` WHERE ${conditions.join(' AND ')}`;
        }
        
        query += ` ORDER BY ua.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        params.push(limit, offset);
        
        const result = await UserAuthority.query(query, params);
          // Get total count for pagination
        let countQuery = `
            SELECT COUNT(*) as total
            FROM __user_authority ua
            JOIN __user u ON ua.user_id = u.id
            JOIN __authority a ON ua.authority_id = a.id
        `;
        
        if (conditions.length > 0) {
            countQuery += ` WHERE ${conditions.slice(0, -2).join(' AND ')}`;
        }
        
        const countResult = await UserAuthority.query(countQuery, params.slice(0, -2));
        const total = parseInt(countResult.rows[0].total);
        
        res.json({
            success: true,
            data: result.rows,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Error fetching user authorities:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Internal server error',
            error: error.message 
        });
    }
});

// Get specific user-authority relationship
router.get('/:id', protect, async (req, res) => {
    try {
        const { id } = req.params;
          const query = `
            SELECT ua.*, u.username, u.email, a.name as authority_name, a.description as authority_description
            FROM __user_authority ua
            JOIN __user u ON ua.user_id = u.id
            JOIN __authority a ON ua.authority_id = a.id
            WHERE ua.id = $1
        `;
        
        const result = await UserAuthority.query(query, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                message: 'User authority relationship not found' 
            });
        }
        
        res.json({ 
            success: true, 
            data: result.rows[0] 
        });
    } catch (error) {
        console.error('Error fetching user authority:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Internal server error',
            error: error.message 
        });
    }
});

module.exports = router;
