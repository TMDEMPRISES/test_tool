const mongoose = require('mongoose');

const apiCollectionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Collection name is required'],
    trim: true,
  },
  baseUrl: {
    type: String,
    required: [true, 'Base URL is required'],
    trim: true,
  },
  defaultHeaders: {
    type: Map,
    of: String,
    default: {},
  },
  rateLimit: {
    maxRequests: {
      type: Number,
      default: 60,
    },
    windowMs: {
      type: Number,
      default: 60000, // 1 minute
    },
  },
  retryConfig: {
    maxRetries: {
      type: Number,
      default: 3,
    },
    strategy: {
      type: String,
      enum: ['fixed', 'exponential'],
      default: 'exponential',
    },
    delayMs: {
      type: Number,
      default: 1000,
    },
  },
  description: {
    type: String,
    default: '',
  },
  color: {
    type: String,
    default: '#58a6ff',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('ApiCollection', apiCollectionSchema);
