const express = require('express');
const router = express.Router();
const ProductionArticle = require('../models/ProductionArticle');
const { protect, moderatorOrAdmin } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

// GET /api/production-articles - Get all production articles with filtering
router.get('/', async (req, res) => {
  try {
    const {
      limit = 50,
      offset = 0,
      article_type,
      featured_only,
      language,
      search,
      author,
      production_id
    } = req.query;

    const options = {
      limit: parseInt(limit),
      offset: parseInt(offset)
    };

    if (article_type) options.article_type = article_type;
    if (featured_only === 'true') options.featured_only = true;
    if (language) options.language = language;
    if (search) options.search = search;
    if (author) options.author = author;
    
    if (production_id) {
      // If production_id is specified, use findByProductionId method
      const articles = await ProductionArticle.findByProductionId(production_id, options);
      const total = await ProductionArticle.count({ production_id });
      
      return res.json({
        articles,
        pagination: {
          total,
          limit: options.limit,
          offset: options.offset,
          pages: Math.ceil(total / options.limit)
        }
      });
    }

    const articles = await ProductionArticle.findAll(options);
    const total = await ProductionArticle.count(options);

    res.json({
      articles,
      pagination: {
        total,
        limit: options.limit,
        offset: options.offset,
        pages: Math.ceil(total / options.limit)
      }
    });
  } catch (error) {
    console.error('Error fetching production articles:', error);
    res.status(500).json({
      message: 'Failed to fetch production articles',
      error: error.message
    });
  }
});

// GET /api/production-articles/:id - Get specific production article
router.get('/:id', async (req, res) => {
  try {
    const article = await ProductionArticle.findById(req.params.id);
    
    if (!article) {
      return res.status(404).json({ message: 'Production article not found' });
    }

    res.json(article);
  } catch (error) {
    console.error('Error fetching production article:', error);
    res.status(500).json({
      message: 'Failed to fetch production article',
      error: error.message
    });
  }
});

// GET /api/production-articles/production/:productionId - Get articles for specific production
router.get('/production/:productionId', async (req, res) => {
  try {
    const { 
      limit = 50, 
      offset = 0, 
      article_type, 
      featured_only, 
      language 
    } = req.query;
    
    const options = {
      limit: parseInt(limit),
      offset: parseInt(offset)
    };
    
    if (article_type) options.article_type = article_type;
    if (featured_only === 'true') options.featured_only = true;
    if (language) options.language = language;

    const articles = await ProductionArticle.findByProductionId(req.params.productionId, options);
    const total = await ProductionArticle.count({ production_id: req.params.productionId });

    res.json({
      articles,
      pagination: {
        total,
        limit: options.limit,
        offset: options.offset,
        pages: Math.ceil(total / options.limit)
      }
    });
  } catch (error) {
    console.error('Error fetching production articles:', error);
    res.status(500).json({
      message: 'Failed to fetch production articles',
      error: error.message
    });
  }
});

// GET /api/production-articles/type/:articleType - Get articles by type
router.get('/type/:articleType', async (req, res) => {
  try {
    const { limit = 50, offset = 0, featured_only } = req.query;
    
    const options = {
      limit: parseInt(limit),
      offset: parseInt(offset)
    };
    
    if (featured_only === 'true') {
      options.featured_only = true;
    }

    const articles = await ProductionArticle.getByType(req.params.articleType, options);
    const total = await ProductionArticle.count({ 
      article_type: req.params.articleType,
      featured_only: featured_only === 'true'
    });

    res.json({
      articles,
      pagination: {
        total,
        limit: options.limit,
        offset: options.offset,
        pages: Math.ceil(total / options.limit)
      }
    });
  } catch (error) {
    console.error('Error fetching articles by type:', error);
    res.status(500).json({
      message: 'Failed to fetch articles by type',
      error: error.message
    });
  }
});

// GET /api/production-articles/types/list - Get available article types
router.get('/types/list', async (req, res) => {
  try {
    const types = await ProductionArticle.getArticleTypes();
    res.json(types);
  } catch (error) {
    console.error('Error fetching article types:', error);
    res.status(500).json({
      message: 'Failed to fetch article types',
      error: error.message
    });
  }
});

// POST /api/production-articles - Create new production article (requires admin/moderator auth)
router.post('/', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const articleData = req.body;

    // Validate required fields
    if (!articleData.production_id || !articleData.title) {
      return res.status(400).json({
        message: 'Production ID and title are required'
      });
    }

    const article = await ProductionArticle.create(articleData);

    res.status(201).json({
      message: 'Production article created successfully',
      article
    });
  } catch (error) {
    console.error('Error creating production article:', error);
    res.status(500).json({
      message: 'Failed to create production article',
      error: error.message
    });
  }
});

// PUT /api/production-articles/:id - Update production article (requires admin/moderator auth)
router.put('/:id', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const articleData = req.body;

    const article = await ProductionArticle.update(req.params.id, articleData);

    if (!article) {
      return res.status(404).json({ message: 'Production article not found' });
    }

    res.json({
      message: 'Production article updated successfully',
      article
    });
  } catch (error) {
    console.error('Error updating production article:', error);
    res.status(500).json({
      message: 'Failed to update production article',
      error: error.message
    });
  }
});

// DELETE /api/production-articles/:id - Delete production article (requires admin/moderator auth)
router.delete('/:id', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const deleted = await ProductionArticle.delete(req.params.id);

    if (!deleted) {
      return res.status(404).json({ message: 'Production article not found' });
    }

    res.json({ message: 'Production article deleted successfully' });
  } catch (error) {
    console.error('Error deleting production article:', error);
    res.status(500).json({
      message: 'Failed to delete production article',
      error: error.message
    });
  }
});

// PUT /api/production-articles/:id/featured - Toggle featured status (requires admin/moderator auth)
router.put('/:id/featured', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { is_featured = true } = req.body;
    
    const article = await ProductionArticle.setFeatured(req.params.id, is_featured);

    if (!article) {
      return res.status(404).json({ message: 'Production article not found' });
    }

    res.json({
      message: `Production article ${is_featured ? 'marked as featured' : 'unfeatured'} successfully`,
      article
    });
  } catch (error) {
    console.error('Error updating featured status:', error);
    res.status(500).json({
      message: 'Failed to update featured status',
      error: error.message
    });
  }
});

// PUT /api/production-articles/production/:productionId/ranking - Update article rankings (requires admin/moderator auth)
router.put('/production/:productionId/ranking', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { rankings } = req.body;

    if (!Array.isArray(rankings)) {
      return res.status(400).json({
        message: 'Rankings must be an array of {id, rank} objects'
      });
    }

    await ProductionArticle.updateRanking(req.params.productionId, rankings);

    res.json({ message: 'Article rankings updated successfully' });
  } catch (error) {
    console.error('Error updating article rankings:', error);
    res.status(500).json({
      message: 'Failed to update article rankings',
      error: error.message
    });
  }
});

// DELETE /api/production-articles/production/:productionId - Delete all articles for production (requires admin auth)
router.delete('/production/:productionId', protect, authorize(['admin']), async (req, res) => {
  try {
    const deletedCount = await ProductionArticle.deleteByProductionId(req.params.productionId);

    res.json({
      message: `${deletedCount} production articles deleted successfully`,
      deletedCount
    });
  } catch (error) {
    console.error('Error deleting production articles:', error);
    res.status(500).json({
      message: 'Failed to delete production articles',
      error: error.message
    });
  }
});

// POST /api/production-articles/batch - Create multiple articles (requires admin/moderator auth)
router.post('/batch', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { articles } = req.body;

    if (!Array.isArray(articles)) {
      return res.status(400).json({
        message: 'Articles must be an array'
      });
    }

    const createdArticles = [];
    const errors = [];

    for (let i = 0; i < articles.length; i++) {
      try {
        const articleData = articles[i];

        // Validate required fields
        if (!articleData.production_id || !articleData.title) {
          errors.push(`Article ${i + 1}: Production ID and title are required`);
          continue;
        }

        const article = await ProductionArticle.create(articleData);
        createdArticles.push(article);
      } catch (error) {
        errors.push(`Article ${i + 1}: ${error.message}`);
      }
    }

    res.status(201).json({
      message: `${createdArticles.length} articles created successfully`,
      articles: createdArticles,
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error) {
    console.error('Error creating articles:', error);
    res.status(500).json({
      message: 'Failed to create articles',
      error: error.message
    });
  }
});

module.exports = router;
