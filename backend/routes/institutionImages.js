const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const InstitutionImage = require('../models/InstitutionImage');
const { protect, moderatorOrAdmin } = require('../middleware/auth');

// Set up multer storage for image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads/institutions');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, `institution-${Date.now()}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png|gif/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb('Error: Doar imagini!');
    }
  }
});

// @route   POST /api/institution-images/:institutionId
// @desc    Upload image for institution
// @access  Protected
router.post('/:institutionId', protect, moderatorOrAdmin, upload.single('image'), async (req, res) => {
  try {
    const { institutionId } = req.params;
    if (!req.file) return res.status(400).json({ error: 'Nicio imagine încărcată.' });
    
    const imageData = {
      institutionId,
      filename: req.file.filename,
      originalName: req.file.originalname,
      description: req.body.description || ''
    };
    
    const image = await InstitutionImage.create(imageData);
    res.status(201).json(image);
  } catch (err) {
    console.error('Error uploading institution image:', err);
    res.status(500).json({ error: 'Eroare la încărcarea imaginii.' });
  }
});

// @route   GET /api/institution-images/:institutionId
// @desc    Get all images for an institution
// @access  Public
router.get('/:institutionId', async (req, res) => {
  try {
    const images = await InstitutionImage.findByInstitutionId(req.params.institutionId);
    res.json(images);
  } catch (err) {
    console.error('Error fetching institution images:', err);
    res.status(500).json({ error: 'Eroare la listarea imaginilor.' });
  }
});

// @route   DELETE /api/institution-images/:imageId
// @desc    Delete an image
// @access  Protected
router.delete('/:imageId', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const image = await InstitutionImage.findById(req.params.imageId);
    if (!image) return res.status(404).json({ error: 'Imaginea nu a fost găsită.' });
    
    // Delete file from disk
    const filePath = path.join(__dirname, '../uploads/institutions', image.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    
    await InstitutionImage.deleteById(req.params.imageId);
    res.json({ message: 'Imagine ștearsă cu succes.' });
  } catch (err) {
    console.error('Error deleting institution image:', err);
    res.status(500).json({ error: 'Eroare la ștergerea imaginii.' });
  }
});

module.exports = router;
