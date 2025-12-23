require('dotenv').config();
const express = require('express');
const routeController = require('./controllers/routeController');
const apiConfig = require('./config/apiConfig');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok',
    timestamp: new Date().toISOString(),
    config: {
      amadeusConfigured: !!(apiConfig.amadeus.clientId && apiConfig.amadeus.clientSecret),
      googleMapsConfigured: !!apiConfig.googleMaps.apiKey
    }
  });
});

// API Routes
app.post('/api/search-routes', routeController.searchRoutes);
app.get('/api/price-calendar', routeController.getPriceCalendar);

// Error handling (404 must be after all route handlers)
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler (must be last)
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

app.listen(PORT, () => {
  console.log(`\n🚀 Server running at http://localhost:${PORT}`);
  console.log(`   POST /api/search-routes`);
  console.log(`   GET  /api/price-calendar`);
  console.log(`   GET  /api/health`);
});
