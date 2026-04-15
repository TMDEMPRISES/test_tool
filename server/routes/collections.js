const express = require('express');
const router = express.Router();
const ApiCollection = require('../models/ApiCollection');
const { getRateLimitStatus, clearRateLimit } = require('../middleware/rateLimiter');

// GET all collections
router.get('/', async (req, res) => {
  try {
    const collections = await ApiCollection.find().sort({ createdAt: -1 });
    
    // Attach rate limit status to each collection
    const collectionsWithStatus = collections.map(col => {
      const colObj = col.toObject();
      colObj.rateLimitStatus = getRateLimitStatus(col._id.toString(), col.rateLimit);
      return colObj;
    });

    res.json(collectionsWithStatus);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single collection
router.get('/:id', async (req, res) => {
  try {
    const collection = await ApiCollection.findById(req.params.id);
    if (!collection) {
      return res.status(404).json({ error: 'Collection not found' });
    }
    const colObj = collection.toObject();
    colObj.rateLimitStatus = getRateLimitStatus(collection._id.toString(), collection.rateLimit);
    res.json(colObj);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create collection
router.post('/', async (req, res) => {
  try {
    const { name, baseUrl, defaultHeaders, rateLimit, retryConfig, description, color } = req.body;
    
    const collection = new ApiCollection({
      name,
      baseUrl,
      defaultHeaders: defaultHeaders || {},
      rateLimit: rateLimit || {},
      retryConfig: retryConfig || {},
      description: description || '',
      color: color || '#58a6ff',
    });

    const saved = await collection.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// PUT update collection
router.put('/:id', async (req, res) => {
  try {
    const { name, baseUrl, defaultHeaders, rateLimit, retryConfig, description, color } = req.body;

    const collection = await ApiCollection.findByIdAndUpdate(
      req.params.id,
      { name, baseUrl, defaultHeaders, rateLimit, retryConfig, description, color },
      { new: true, runValidators: true }
    );

    if (!collection) {
      return res.status(404).json({ error: 'Collection not found' });
    }

    res.json(collection);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE collection
router.delete('/:id', async (req, res) => {
  try {
    const collection = await ApiCollection.findByIdAndDelete(req.params.id);
    if (!collection) {
      return res.status(404).json({ error: 'Collection not found' });
    }
    // Clear rate limit data
    clearRateLimit(req.params.id);
    res.json({ message: 'Collection deleted', id: req.params.id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
