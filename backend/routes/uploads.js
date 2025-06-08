const express = require('express');
const router = express.Router();
const Upload = require('../models/Upload');
const { protect, moderatorOrAdmin } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');
const path = require('path');
const fs = require('fs').promises;

// Configure multer for different upload types
const imageUpload = Upload.configureStorage('uploads/images');
const documentUpload = Upload.configureStorage('uploads/documents');
const videoUpload = Upload.configureStorage('uploads/videos');
const audioUpload = Upload.configureStorage('uploads/audio');
const generalUpload = Upload.configureStorage('uploads/general');

// Get all uploads with optional filters
router.get('/', protect, async (req, res) => {
  try {
    const { 
      upload_type, 
      entity_type, 
      entity_id,
      mime_type,
      uploaded_by,
      is_active,
      search,
      page = 1, 
      limit = 10 
    } = req.query;
    
    const filters = {};
    if (upload_type) filters.upload_type = upload_type;
    if (entity_type) filters.entity_type = entity_type;
    if (entity_id) filters.entity_id = entity_id;
    if (mime_type) filters.mime_type = mime_type;
    if (uploaded_by) filters.uploaded_by = uploaded_by;
    if (is_active !== undefined) filters.is_active = is_active === 'true';
    if (search) filters.search = search;
    
    const result = await Upload.findAll(filters, parseInt(page), parseInt(limit));
    res.json(result);
  } catch (error) {
    console.error('Error fetching uploads:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get upload by ID
router.get('/:id', protect, async (req, res) => {
  try {
    const upload = await Upload.findById(req.params.id);
    if (!upload) {
      return res.status(404).json({ error: 'Upload not found' });
    }
    res.json(upload);
  } catch (error) {
    console.error('Error fetching upload:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get uploads by entity
router.get('/entity/:entityType/:entityId', protect, async (req, res) => {
  try {
    const { entityType, entityId } = req.params;
    const uploads = await Upload.findByEntity(entityType, entityId);
    res.json(uploads);
  } catch (error) {
    console.error('Error fetching uploads by entity:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get upload statistics
router.get('/stats/overview', protect, async (req, res) => {
  try {
    const stats = await Upload.getStatistics();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching upload statistics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get upload types
router.get('/types/available', async (req, res) => {
  try {
    const types = await Upload.getUploadTypes();
    res.json(types);
  } catch (error) {
    console.error('Error fetching upload types:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Upload image files
router.post('/images', protect, imageUpload.array('files', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const { entity_type, entity_id, metadata } = req.body;
    const uploadedFiles = [];

    for (const file of req.files) {
      const uploadData = {
        filename: file.filename,
        original_name: file.originalname,
        mime_type: file.mimetype,
        size: file.size,
        file_path: file.path,
        upload_type: 'image',
        entity_type,
        entity_id,
        uploaded_by: req.user.id,
        metadata: metadata ? JSON.parse(metadata) : {}
      };

      const upload = await Upload.create(uploadData);
      uploadedFiles.push(upload);
    }

    res.status(201).json({
      message: `${uploadedFiles.length} files uploaded successfully`,
      uploads: uploadedFiles
    });
  } catch (error) {
    console.error('Error uploading images:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Upload document files
router.post('/documents', protect, documentUpload.array('files', 5), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const { entity_type, entity_id, metadata } = req.body;
    const uploadedFiles = [];

    for (const file of req.files) {
      const uploadData = {
        filename: file.filename,
        original_name: file.originalname,
        mime_type: file.mimetype,
        size: file.size,
        file_path: file.path,
        upload_type: 'document',
        entity_type,
        entity_id,
        uploaded_by: req.user.id,
        metadata: metadata ? JSON.parse(metadata) : {}
      };

      const upload = await Upload.create(uploadData);
      uploadedFiles.push(upload);
    }

    res.status(201).json({
      message: `${uploadedFiles.length} files uploaded successfully`,
      uploads: uploadedFiles
    });
  } catch (error) {
    console.error('Error uploading documents:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Upload video files
router.post('/videos', protect, videoUpload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { entity_type, entity_id, metadata } = req.body;

    const uploadData = {
      filename: req.file.filename,
      original_name: req.file.originalname,
      mime_type: req.file.mimetype,
      size: req.file.size,
      file_path: req.file.path,
      upload_type: 'video',
      entity_type,
      entity_id,
      uploaded_by: req.user.id,
      metadata: metadata ? JSON.parse(metadata) : {}
    };

    const upload = await Upload.create(uploadData);

    res.status(201).json({
      message: 'Video uploaded successfully',
      upload
    });
  } catch (error) {
    console.error('Error uploading video:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Upload audio files
router.post('/audio', protect, audioUpload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { entity_type, entity_id, metadata } = req.body;

    const uploadData = {
      filename: req.file.filename,
      original_name: req.file.originalname,
      mime_type: req.file.mimetype,
      size: req.file.size,
      file_path: req.file.path,
      upload_type: 'audio',
      entity_type,
      entity_id,
      uploaded_by: req.user.id,
      metadata: metadata ? JSON.parse(metadata) : {}
    };

    const upload = await Upload.create(uploadData);

    res.status(201).json({
      message: 'Audio uploaded successfully',
      upload
    });
  } catch (error) {
    console.error('Error uploading audio:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// General file upload
router.post('/general', protect, generalUpload.array('files', 5), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    const { entity_type, entity_id, metadata } = req.body;
    const uploadedFiles = [];

    for (const file of req.files) {
      const uploadData = {
        filename: file.filename,
        original_name: file.originalname,
        mime_type: file.mimetype,
        size: file.size,
        file_path: file.path,
        upload_type: 'general',
        entity_type,
        entity_id,
        uploaded_by: req.user.id,
        metadata: metadata ? JSON.parse(metadata) : {}
      };

      const upload = await Upload.create(uploadData);
      uploadedFiles.push(upload);
    }

    res.status(201).json({
      message: `${uploadedFiles.length} files uploaded successfully`,
      uploads: uploadedFiles
    });
  } catch (error) {
    console.error('Error uploading files:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update upload metadata
router.put('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { metadata, entity_type, entity_id, is_active } = req.body;
    
    const updateData = {};
    if (metadata !== undefined) updateData.metadata = metadata;
    if (entity_type !== undefined) updateData.entity_type = entity_type;
    if (entity_id !== undefined) updateData.entity_id = entity_id;
    if (is_active !== undefined) updateData.is_active = is_active;
    
    const upload = await Upload.update(req.params.id, updateData);
    if (!upload) {
      return res.status(404).json({ error: 'Upload not found' });
    }
    
    res.json(upload);
  } catch (error) {
    console.error('Error updating upload:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Soft delete upload (deactivate)
router.patch('/:id/deactivate', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const upload = await Upload.deactivate(req.params.id);
    if (!upload) {
      return res.status(404).json({ error: 'Upload not found' });
    }
    
    res.json({ message: 'Upload deactivated successfully', upload });
  } catch (error) {
    console.error('Error deactivating upload:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete upload (and file)
router.delete('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const upload = await Upload.findById(req.params.id);
    if (!upload) {
      return res.status(404).json({ error: 'Upload not found' });
    }

    // Delete the physical file
    try {
      await fs.unlink(upload.file_path);
    } catch (fileError) {
      console.warn('Could not delete physical file:', fileError.message);
    }

    // Delete from database
    await Upload.delete(req.params.id);
    
    res.json({ message: 'Upload deleted successfully' });
  } catch (error) {
    console.error('Error deleting upload:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Serve uploaded files
router.get('/serve/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    
    // Find upload by filename to verify it exists and get metadata
    const upload = await Upload.findByFilename(filename);
    if (!upload || !upload.is_active) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Check if file exists on disk
    try {
      await fs.access(upload.file_path);
    } catch {
      return res.status(404).json({ error: 'Physical file not found' });
    }

    // Set appropriate headers
    res.setHeader('Content-Type', upload.mime_type);
    res.setHeader('Content-Disposition', `inline; filename="${upload.original_name}"`);
    
    // Stream the file
    res.sendFile(path.resolve(upload.file_path));
  } catch (error) {
    console.error('Error serving file:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Download file with original name
router.get('/download/:id', protect, async (req, res) => {
  try {
    const upload = await Upload.findById(req.params.id);
    if (!upload || !upload.is_active) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Check if file exists on disk
    try {
      await fs.access(upload.file_path);
    } catch {
      return res.status(404).json({ error: 'Physical file not found' });
    }

    // Set download headers
    res.setHeader('Content-Type', upload.mime_type);
    res.setHeader('Content-Disposition', `attachment; filename="${upload.original_name}"`);
    
    // Stream the file
    res.sendFile(path.resolve(upload.file_path));
  } catch (error) {
    console.error('Error downloading file:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
