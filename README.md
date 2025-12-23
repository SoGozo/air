# Smart Travel Route Planner

An intelligent travel planning system that finds the most cost-effective routes by combining flights and ground transportation.

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Run quick configuration check
node scripts/quick-test.js

# 3. Test API connections
npm run test:apis

# 4. Start the server
npm start
```

## 📋 Features

- **Multi-Modal Route Planning**: Combines flights, driving, and bus options
- **Price Optimization**: Finds cheapest routes by considering nearby airports
- **Flexible Search**: Filter by price, duration, layovers, airlines, and dates
- **Price Calendar**: Shows price trends across different travel dates
- **Intelligent Recommendations**: Explains why certain routes are better

## 🔧 Setup

### Prerequisites
- Node.js 14+ installed
- npm or yarn package manager

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure API Keys

Create a `.env` file in the project root:

```bash
# Flight APIs (REQUIRED)
AMADEUS_CLIENT_ID=your_amadeus_client_id
AMADEUS_CLIENT_SECRET=your_amadeus_client_secret

# Ground Transportation (OPTIONAL)
GOOGLE_MAPS_API_KEY=your_google_maps_api_key

# Server Configuration
PORT=3000
NODE_ENV=development
CACHE_TTL=3600
```

**Get API Keys:**
- **Amadeus**: https://developers.amadeus.com (Free tier: 2,000 requests/month)
- **Google Maps**: https://console.cloud.google.com (Free: $200 credit/month)

### 3. Test Your Setup

```bash
# Quick module check
node scripts/quick-test.js

# Full API connection test
npm run test:apis
```

### 4. Start the Server

```bash
npm start
```

Server will run at: `http://localhost:3000`

## 📡 API Endpoints

### 1. Health Check

```bash
GET /api/health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-01-15T10:30:00.000Z",
  "config": {
    "amadeusConfigured": true,
    "googleMapsConfigured": true
  }
}
```

### 2. Search Routes

```bash
POST /api/search-routes
Content-Type: application/json

{
  "origin": "LBB",
  "destination": "DFW",
  "departureDate": "2025-02-15",
  "returnDate": "2025-02-20",
  "filters": {
    "sortBy": "cheapest",
    "maxPrice": 500,
    "maxDuration": 600,
    "maxLayovers": 1
  }
}
```

**Filter Options:**
- `sortBy`: "cheapest" | "fastest" | "fewest-layovers" | "balanced"
- `maxPrice`: Maximum budget in USD
- `maxDuration`: Maximum travel time in minutes
- `preferredAirlines`: Array of airline codes (e.g., ["AA", "DL"])
- `maxLayovers`: Maximum number of layovers

**Example Response:**
```json
{
  "success": true,
  "routes": [
    {
      "type": "direct",
      "totalPrice": 250,
      "totalDuration": 75,
      "layovers": 0,
      "currency": "USD",
      "segments": [
        {
          "departure": {...},
          "arrival": {...},
          "carrier": "AA",
          "flightNumber": "1234"
        }
      ],
      "explanation": "This is the cheapest option available. No layovers - direct flight connection. Total travel time: 1h 15m."
    }
  ],
  "metadata": {
    "searchedAt": "2025-01-15T10:30:00.000Z",
    "totalRoutes": 5
  }
}
```

### 3. Price Calendar

```bash
GET /api/price-calendar?origin=LBB&destination=DFW&month=2&year=2025
```

**Response:**
```json
{
  "success": true,
  "calendar": [
    {
      "date": "2025-02-01",
      "price": 250,
      "available": true,
      "isPeakDay": false,
      "trend": "good",
      "savings": 30
    }
  ]
}
```

## 🧪 Testing Examples

### cURL Examples

```bash
# Test health endpoint
curl http://localhost:3000/api/health

# Search for flights
curl -X POST http://localhost:3000/api/search-routes \
  -H "Content-Type: application/json" \
  -d '{
    "origin": "LBB",
    "destination": "DFW",
    "departureDate": "2025-02-15"
  }'

# Get price calendar
curl "http://localhost:3000/api/price-calendar?origin=LBB&destination=DFW&month=2&year=2025"
```

## 📁 Project Structure

```
air/
├── src/
│   ├── config/
│   │   └── apiConfig.js          # API configuration
│   ├── controllers/
│   │   └── routeController.js    # Request handlers
│   ├── services/
│   │   ├── flightService.js      # Amadeus API integration
│   │   ├── groundTransportService.js  # Ground transport
│   │   ├── routePlanner.js       # Multi-modal planning
│   │   ├── routeOptimizer.js     # Route ranking
│   │   └── priceAnalyzer.js      # Price analysis
│   └── index.js                  # Express server
├── scripts/
│   ├── test-apis.js             # API connection tests
│   ├── setup-wizard.js          # Interactive setup
│   └── quick-test.js            # Quick validation
├── .env                         # Your API keys (DO NOT COMMIT)
├── .env.example                 # Template for API keys
├── package.json
└── README.md
```

## 🔍 Troubleshooting

### Issue: npm run test:apis fails

**Solution:**
1. Check `.env` file exists
2. Verify no spaces around `=` in `.env`
3. Ensure API keys are correct
4. Run `node scripts/quick-test.js` first

### Issue: Authentication failed

**Solution:**
1. Regenerate keys at https://developers.amadeus.com
2. Use test environment keys (not production)
3. Check for typos in Client ID/Secret

### Issue: No routes found

**Solution:**
1. Use IATA airport codes (e.g., "LBB" not "Lubbock")
2. Try dates 2+ weeks in the future
3. Check test API data availability

## 🛠️ Development

```bash
# Start with auto-reload
npm run dev

# Run setup wizard
npm run setup

# Test APIs
npm run test:apis

# Quick validation
node scripts/quick-test.js
```

## 🚀 Future Enhancements

- [ ] Add train routes (Amtrak API)
- [ ] Hotel + flight packages
- [ ] Real-time price alerts
- [ ] Historical price data
- [ ] Carbon footprint calculations
- [ ] Mobile app
- [ ] User accounts and saved searches
- [ ] Integration with booking platforms

## 📄 License

MIT

## 🤝 Contributing

Contributions welcome! Please open an issue or submit a pull request.
