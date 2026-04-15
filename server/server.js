const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./config/db');
const collectionRoutes = require('./routes/collections');
const proxyRoutes = require('./routes/proxy');
const historyRoutes = require('./routes/history');

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Routes
app.use('/api/collections', collectionRoutes);
app.use('/api/proxy', proxyRoutes);
app.use('/api/history', historyRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Connect to MongoDB and start server
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 DevTools Hub server running on http://localhost:${PORT}`);
  });
});
