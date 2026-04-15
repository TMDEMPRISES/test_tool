const express = require('express');
const router = express.Router();
const ApiCollection = require('../models/ApiCollection');
const RequestHistory = require('../models/RequestHistory');
const { executeWithRetry } = require('../utils/retryHandler');
const { checkRateLimit, recordRequest } = require('../middleware/rateLimiter');

// POST /api/proxy/send - Core proxy endpoint
router.post('/send', async (req, res) => {
  try {
    const {
      collectionId,
      method = 'GET',
      url,
      headers = {},
      body = null,
      queryParams = {},
      timeout = 30000,
    } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    let collection = null;
    let retryConfig = { maxRetries: 0, strategy: 'fixed', delayMs: 1000 };
    let mergedHeaders = { ...headers };

    // If collection is specified, load its config
    if (collectionId) {
      collection = await ApiCollection.findById(collectionId);
      if (collection) {
        // Check rate limit
        const rateLimitResult = checkRateLimit(collectionId, collection.rateLimit);
        if (!rateLimitResult.allowed) {
          // Save failed request to history
          await RequestHistory.create({
            collectionId,
            collectionName: collection.name,
            method: method.toUpperCase(),
            url,
            requestHeaders: headers,
            requestBody: body,
            responseStatus: 429,
            responseBody: { error: 'Rate limit exceeded', retryAfterMs: rateLimitResult.retryAfterMs },
            responseTime: 0,
            retryAttempts: 0,
            errorType: 'rate_limit',
            errorMessage: `Rate limit exceeded. Retry after ${Math.ceil(rateLimitResult.retryAfterMs / 1000)}s`,
            success: false,
          });

          return res.status(429).json({
            success: false,
            status: 429,
            statusText: 'Rate Limited',
            data: null,
            responseTime: 0,
            retryAttempts: 0,
            errorType: 'rate_limit',
            errorMessage: `Rate limit exceeded. Retry after ${Math.ceil(rateLimitResult.retryAfterMs / 1000)}s`,
            rateLimit: rateLimitResult,
          });
        }

        // Record this request
        recordRequest(collectionId);

        // Merge collection defaults
        retryConfig = collection.retryConfig || retryConfig;
        const defaultHeaders = collection.defaultHeaders instanceof Map
          ? Object.fromEntries(collection.defaultHeaders)
          : collection.defaultHeaders || {};
        mergedHeaders = { ...defaultHeaders, ...headers };
      }
    }

    // Build the full URL with query params
    let fullUrl = url;
    const queryString = Object.entries(queryParams)
      .filter(([_, v]) => v !== '' && v !== undefined)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');
    if (queryString) {
      fullUrl += (fullUrl.includes('?') ? '&' : '?') + queryString;
    }

    // Execute request with retry
    const result = await executeWithRetry(
      {
        method: method.toUpperCase(),
        url: fullUrl,
        headers: mergedHeaders,
        data: body,
        timeout,
      },
      retryConfig
    );

    // Save to history
    await RequestHistory.create({
      collectionId: collectionId || null,
      collectionName: collection ? collection.name : 'Uncategorized',
      method: method.toUpperCase(),
      url: fullUrl,
      requestHeaders: mergedHeaders,
      requestBody: body,
      responseStatus: result.status,
      responseHeaders: result.headers,
      responseBody: result.data,
      responseTime: result.responseTime,
      responseSize: result.responseSize,
      retryAttempts: result.retryAttempts,
      errorType: result.errorType,
      errorMessage: result.errorMessage,
      success: result.success,
    });

    // Return full result
    res.json({
      ...result,
      rateLimit: collection
        ? checkRateLimit(collectionId, collection.rateLimit)
        : null,
    });
  } catch (error) {
    console.error('Proxy error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
