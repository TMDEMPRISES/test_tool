/**
 * Classify HTTP errors into meaningful categories
 */
function classifyError(error, statusCode) {
  // Network-level errors (no response received)
  if (error && !statusCode) {
    if (error.code === 'ECONNREFUSED') return { type: 'network', message: 'Connection refused - server may be down' };
    if (error.code === 'ENOTFOUND') return { type: 'network', message: 'DNS lookup failed - host not found' };
    if (error.code === 'ECONNRESET') return { type: 'network', message: 'Connection reset by server' };
    if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') return { type: 'timeout', message: 'Request timed out' };
    if (error.code === 'ERR_NETWORK') return { type: 'network', message: 'Network error' };
    return { type: 'network', message: error.message || 'Unknown network error' };
  }

  // HTTP status-based classification
  if (statusCode === 401) return { type: 'auth', message: 'Unauthorized - invalid or missing credentials' };
  if (statusCode === 403) return { type: 'auth', message: 'Forbidden - insufficient permissions' };
  if (statusCode === 429) return { type: 'rate_limit', message: 'Rate limited - too many requests' };
  if (statusCode >= 400 && statusCode < 500) return { type: 'client', message: `Client error (${statusCode})` };
  if (statusCode >= 500) return { type: 'server', message: `Server error (${statusCode})` };

  return null; // No error
}

/**
 * Determine if an error is retryable
 */
function isRetryable(errorType, statusCode) {
  if (errorType === 'server') return true;
  if (errorType === 'timeout') return true;
  if (errorType === 'network') return true;
  if (statusCode === 429) return true; // Rate limit - retry after cooldown
  return false;
}

module.exports = { classifyError, isRetryable };
