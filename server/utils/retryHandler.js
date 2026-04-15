const axios = require('axios');
const { classifyError, isRetryable } = require('./errorClassifier');

/**
 * Execute an HTTP request with automatic retry logic
 * 
 * @param {Object} requestConfig - Axios request configuration
 * @param {Object} retryConfig - Retry configuration
 * @param {number} retryConfig.maxRetries - Maximum retry attempts
 * @param {string} retryConfig.strategy - 'fixed' or 'exponential'
 * @param {number} retryConfig.delayMs - Base delay in milliseconds
 * @returns {Object} Result with response data and metadata
 */
async function executeWithRetry(requestConfig, retryConfig = {}) {
  const { maxRetries = 3, strategy = 'exponential', delayMs = 1000 } = retryConfig;
  
  let lastError = null;
  let attempts = 0;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    attempts = attempt;
    const startTime = Date.now();

    try {
      const response = await axios({
        ...requestConfig,
        timeout: requestConfig.timeout || 30000, // 30s default timeout
        validateStatus: () => true, // Don't throw on any status code
      });

      const responseTime = Date.now() - startTime;
      const errorInfo = classifyError(null, response.status);

      // If error is retryable and we have retries left, retry
      if (errorInfo && isRetryable(errorInfo.type, response.status) && attempt < maxRetries) {
        lastError = errorInfo;
        const delay = calculateDelay(strategy, delayMs, attempt);
        await sleep(delay);
        continue;
      }

      // Calculate response size
      let responseSize = 0;
      try {
        responseSize = JSON.stringify(response.data).length;
      } catch {
        responseSize = 0;
      }

      return {
        success: response.status >= 200 && response.status < 300,
        status: response.status,
        statusText: response.statusText,
        headers: flattenHeaders(response.headers),
        data: response.data,
        responseTime,
        responseSize,
        retryAttempts: attempt,
        errorType: errorInfo ? errorInfo.type : null,
        errorMessage: errorInfo ? errorInfo.message : null,
      };
    } catch (error) {
      const responseTime = Date.now() - startTime;
      const errorInfo = classifyError(error, null);

      // If retryable and retries left, retry
      if (isRetryable(errorInfo.type) && attempt < maxRetries) {
        lastError = errorInfo;
        const delay = calculateDelay(strategy, delayMs, attempt);
        await sleep(delay);
        continue;
      }

      // Final failure
      return {
        success: false,
        status: 0,
        statusText: 'No Response',
        headers: {},
        data: null,
        responseTime,
        responseSize: 0,
        retryAttempts: attempt,
        errorType: errorInfo.type,
        errorMessage: errorInfo.message,
      };
    }
  }

  // Should not reach here, but just in case
  return {
    success: false,
    status: 0,
    statusText: 'Max Retries Exceeded',
    headers: {},
    data: null,
    responseTime: 0,
    responseSize: 0,
    retryAttempts: attempts,
    errorType: lastError?.type || 'network',
    errorMessage: lastError?.message || 'All retry attempts exhausted',
  };
}

/**
 * Calculate delay based on strategy
 */
function calculateDelay(strategy, baseDelay, attempt) {
  if (strategy === 'exponential') {
    // Exponential backoff with jitter
    const exponentialDelay = baseDelay * Math.pow(2, attempt);
    const jitter = Math.random() * baseDelay * 0.5;
    return exponentialDelay + jitter;
  }
  return baseDelay; // Fixed delay
}

/**
 * Flatten axios headers object to simple key-value pairs
 */
function flattenHeaders(headers) {
  const result = {};
  if (headers && typeof headers === 'object') {
    const raw = headers.toJSON ? headers.toJSON() : headers;
    for (const [key, value] of Object.entries(raw)) {
      result[key] = String(value);
    }
  }
  return result;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { executeWithRetry };
