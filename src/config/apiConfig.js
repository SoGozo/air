module.exports = {
  amadeus: {
    clientId: process.env.AMADEUS_CLIENT_ID || '',
    clientSecret: process.env.AMADEUS_CLIENT_SECRET || ''
  },
  googleMaps: {
    apiKey: process.env.GOOGLE_MAPS_API_KEY || ''
  },
  cache: {
    flightsTTL: 3600,        // 1 hour
    routesTTL: 7200,          // 2 hours
    pricesTTL: 1800           // 30 minutes
  }
};
