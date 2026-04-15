const mongoose = require('mongoose');

const requestHistorySchema = new mongoose.Schema({
  collectionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ApiCollection',
    default: null,
  },
  collectionName: {
    type: String,
    default: 'Uncategorized',
  },
  method: {
    type: String,
    required: true,
    enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'],
  },
  url: {
    type: String,
    required: true,
  },
  requestHeaders: {
    type: Map,
    of: String,
    default: {},
  },
  requestBody: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  responseStatus: {
    type: Number,
    default: 0,
  },
  responseHeaders: {
    type: Map,
    of: String,
    default: {},
  },
  responseBody: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  responseTime: {
    type: Number, // milliseconds
    default: 0,
  },
  responseSize: {
    type: Number, // bytes
    default: 0,
  },
  retryAttempts: {
    type: Number,
    default: 0,
  },
  errorType: {
    type: String,
    enum: [null, 'network', 'auth', 'rate_limit', 'server', 'client', 'timeout'],
    default: null,
  },
  errorMessage: {
    type: String,
    default: null,
  },
  success: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

// Index for efficient queries
requestHistorySchema.index({ createdAt: -1 });
requestHistorySchema.index({ collectionId: 1, createdAt: -1 });
requestHistorySchema.index({ method: 1 });
requestHistorySchema.index({ success: 1 });

module.exports = mongoose.model('RequestHistory', requestHistorySchema);
