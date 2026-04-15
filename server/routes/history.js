const express = require('express');
const router = express.Router();
const RequestHistory = require('../models/RequestHistory');

// GET /api/history - Get request history with filters
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      method,
      collectionId,
      success,
      errorType,
      startDate,
      endDate,
    } = req.query;

    const filter = {};
    if (method) filter.method = method.toUpperCase();
    if (collectionId) filter.collectionId = collectionId;
    if (success !== undefined) filter.success = success === 'true';
    if (errorType) filter.errorType = errorType;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const total = await RequestHistory.countDocuments(filter);
    const history = await RequestHistory.find(filter)
      .sort({ createdAt: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    res.json({
      data: history,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/history/stats - Analytics
router.get('/stats', async (req, res) => {
  try {
    const { collectionId, days = 7 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const filter = { createdAt: { $gte: startDate } };
    if (collectionId) filter.collectionId = collectionId;

    const [
      totalRequests,
      successfulRequests,
      avgResponseTime,
      errorDistribution,
      methodDistribution,
      recentRequests,
    ] = await Promise.all([
      // Total requests
      RequestHistory.countDocuments(filter),
      // Successful requests
      RequestHistory.countDocuments({ ...filter, success: true }),
      // Average response time
      RequestHistory.aggregate([
        { $match: filter },
        { $group: { _id: null, avg: { $avg: '$responseTime' } } },
      ]),
      // Error distribution
      RequestHistory.aggregate([
        { $match: { ...filter, errorType: { $ne: null } } },
        { $group: { _id: '$errorType', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      // Method distribution
      RequestHistory.aggregate([
        { $match: filter },
        { $group: { _id: '$method', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      // Recent 10 requests
      RequestHistory.find(filter).sort({ createdAt: -1 }).limit(10),
    ]);

    const successRate = totalRequests > 0
      ? Math.round((successfulRequests / totalRequests) * 100)
      : 0;

    res.json({
      totalRequests,
      successfulRequests,
      failedRequests: totalRequests - successfulRequests,
      successRate,
      avgResponseTime: avgResponseTime.length > 0 ? Math.round(avgResponseTime[0].avg) : 0,
      errorDistribution: errorDistribution.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      methodDistribution: methodDistribution.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      recentRequests,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/history - Clear all history
router.delete('/', async (req, res) => {
  try {
    const result = await RequestHistory.deleteMany({});
    res.json({ message: 'History cleared', deletedCount: result.deletedCount });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/history/:id - Delete single record
router.delete('/:id', async (req, res) => {
  try {
    const record = await RequestHistory.findByIdAndDelete(req.params.id);
    if (!record) {
      return res.status(404).json({ error: 'Record not found' });
    }
    res.json({ message: 'Record deleted', id: req.params.id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
