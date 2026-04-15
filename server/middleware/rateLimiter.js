/**
 * In-memory rate limiter per API collection
 * Tracks request counts within sliding windows
 */

// Store: { collectionId: { timestamps: [epoch_ms, ...] } }
const rateLimitStore = new Map();

/**
 * Check if a request is within the rate limit for a given collection
 * @param {string} collectionId - The collection ID
 * @param {Object} rateLimitConfig - { maxRequests, windowMs }
 * @returns {Object} { allowed, remaining, resetMs, retryAfterMs }
 */
function checkRateLimit(collectionId, rateLimitConfig) {
  const { maxRequests = 60, windowMs = 60000 } = rateLimitConfig || {};
  const now = Date.now();
  const windowStart = now - windowMs;

  // Initialize store for this collection if not exists
  if (!rateLimitStore.has(collectionId)) {
    rateLimitStore.set(collectionId, { timestamps: [] });
  }

  const store = rateLimitStore.get(collectionId);

  // Remove expired timestamps (outside the current window)
  store.timestamps = store.timestamps.filter(ts => ts > windowStart);

  const currentCount = store.timestamps.length;
  const remaining = Math.max(0, maxRequests - currentCount);

  if (currentCount >= maxRequests) {
    // Calculate when the oldest request in the window expires
    const oldestTimestamp = store.timestamps[0];
    const retryAfterMs = oldestTimestamp + windowMs - now;

    return {
      allowed: false,
      remaining: 0,
      total: maxRequests,
      windowMs,
      retryAfterMs: Math.max(0, retryAfterMs),
      resetMs: Math.max(0, retryAfterMs),
    };
  }

  return {
    allowed: true,
    remaining: remaining - 1, // Account for this request
    total: maxRequests,
    windowMs,
    retryAfterMs: 0,
    resetMs: store.timestamps.length > 0 ? store.timestamps[0] + windowMs - now : windowMs,
  };
}

/**
 * Record a request timestamp for rate limiting
 */
function recordRequest(collectionId) {
  if (!rateLimitStore.has(collectionId)) {
    rateLimitStore.set(collectionId, { timestamps: [] });
  }
  rateLimitStore.get(collectionId).timestamps.push(Date.now());
}

/**
 * Get rate limit status for a collection (for dashboard display)
 */
function getRateLimitStatus(collectionId, rateLimitConfig) {
  const { maxRequests = 60, windowMs = 60000 } = rateLimitConfig || {};
  const now = Date.now();
  const windowStart = now - windowMs;

  if (!rateLimitStore.has(collectionId)) {
    return {
      used: 0,
      remaining: maxRequests,
      total: maxRequests,
      windowMs,
      percentage: 0,
    };
  }

  const store = rateLimitStore.get(collectionId);
  store.timestamps = store.timestamps.filter(ts => ts > windowStart);
  const used = store.timestamps.length;

  return {
    used,
    remaining: Math.max(0, maxRequests - used),
    total: maxRequests,
    windowMs,
    percentage: Math.round((used / maxRequests) * 100),
  };
}

/**
 * Get rate limit status for all collections
 */
function getAllRateLimitStatuses() {
  const statuses = {};
  for (const [collectionId] of rateLimitStore) {
    statuses[collectionId] = getRateLimitStatus(collectionId);
  }
  return statuses;
}

/**
 * Clear rate limit data for a collection
 */
function clearRateLimit(collectionId) {
  rateLimitStore.delete(collectionId);
}

module.exports = {
  checkRateLimit,
  recordRequest,
  getRateLimitStatus,
  getAllRateLimitStatuses,
  clearRateLimit,
};
