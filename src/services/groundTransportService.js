const NodeCache = require('node-cache');
const apiConfig = require('../config/apiConfig');

const cache = new NodeCache({ stdTTL: apiConfig.cache.routesTTL });

class GroundTransportService {
  constructor() {
    this.transportModes = ['bus', 'train', 'car', 'rideshare'];
    this.routeDatabase = this.initializeRouteDatabase();
  }

  initializeRouteDatabase() {
    return {
      'LBB-DFW': [
        {
          origin: 'LBB',
          destination: 'DFW',
          type: 'car',
          distance: 345,
          duration: 19800,
          price: 45,
          provider: 'Self Drive',
          departure: '08:00',
          arrival: '13:30',
          notes: 'I-27 North to I-20 East'
        },
        {
          origin: 'LBB',
          destination: 'DFW',
          type: 'bus',
          distance: 345,
          duration: 21600,
          price: 35,
          provider: 'Greyhound',
          departure: '10:00',
          arrival: '16:00',
          stops: 2
        },
        {
          origin: 'LBB',
          destination: 'DFW',
          type: 'rideshare',
          distance: 345,
          duration: 20700,
          price: 55,
          provider: 'BlaBlaCar',
          departure: '09:00',
          arrival: '14:45',
          occupancy: 3
        }
      ],
      'DFW-LAX': [
        {
          origin: 'DFW',
          destination: 'LAX',
          type: 'car',
          distance: 1435,
          duration: 82800,
          price: 185,
          provider: 'Self Drive',
          departure: '08:00',
          arrival: '07:00',
          notes: 'I-20 West through New Mexico, Arizona'
        },
        {
          origin: 'DFW',
          destination: 'LAX',
          type: 'bus',
          distance: 1435,
          duration: 86400,
          price: 120,
          provider: 'Megabus',
          departure: '14:00',
          arrival: '14:00',
          stops: 4
        }
      ],
      'LAX-SFO': [
        {
          origin: 'LAX',
          destination: 'SFO',
          type: 'bus',
          distance: 383,
          duration: 21600,
          price: 45,
          provider: 'Greyhound',
          departure: '07:00',
          arrival: '13:00',
          stops: 1
        },
        {
          origin: 'LAX',
          destination: 'SFO',
          type: 'train',
          distance: 383,
          duration: 14400,
          price: 85,
          provider: 'Amtrak Coast Starlight',
          departure: '10:35',
          arrival: '14:35',
          stops: 0
        },
        {
          origin: 'LAX',
          destination: 'SFO',
          type: 'rideshare',
          distance: 383,
          duration: 20700,
          price: 65,
          provider: 'BlaBlaCar',
          departure: '08:00',
          arrival: '13:45',
          occupancy: 2
        }
      ]
    };
  }

  async searchRoutes(origin, destination, date) {
    const cacheKey = `ground_${origin}_${destination}_${date}`;

    const cached = cache.get(cacheKey);
    if (cached) {
      console.log(`   ✓ Ground routes (cached)`);
      return cached;
    }

    try {
      const routeKey = `${origin}-${destination}`;

      if (this.routeDatabase[routeKey]) {
        const routes = this.routeDatabase[routeKey];
        cache.set(cacheKey, routes);
        console.log(`   ✓ Ground routes found: ${routes.length} options`);
        return routes;
      }

      if (process.env.GOOGLE_MAPS_API_KEY) {
        return await this.searchViaGoogleMaps(origin, destination, date);
      }

      const estimatedRoutes = this.generateEstimatedRoutes(origin, destination);
      cache.set(cacheKey, estimatedRoutes);
      console.log(`   ✓ Ground routes estimated: ${estimatedRoutes.length} options`);
      return estimatedRoutes;

    } catch (error) {
      console.error(`Ground transport error (${origin}→${destination}):`, error.message);
      return [];
    }
  }

  async searchViaGoogleMaps(origin, destination, date) {
    console.log(`   ⚠️  Google Maps integration pending`);
    return [];
  }

  generateEstimatedRoutes(origin, destination) {
    const estimatedDistance = 300;
    const estimatedDuration = 18000;
    const estimatedPrice = 50;

    return [
      {
        origin,
        destination,
        type: 'car',
        distance: estimatedDistance,
        duration: estimatedDuration,
        price: estimatedPrice,
        provider: 'Estimated',
        departure: '09:00',
        arrival: '14:00',
        isEstimated: true
      },
      {
        origin,
        destination,
        type: 'bus',
        distance: estimatedDistance,
        duration: estimatedDuration + 3600,
        price: estimatedPrice - 15,
        provider: 'Estimated Bus',
        departure: '10:00',
        arrival: '15:00',
        isEstimated: true
      }
    ];
  }

  async getPricing(origin, destination, transportType) {
    const routes = await this.searchRoutes(origin, destination, new Date().toISOString().split('T')[0]);
    const filtered = routes.filter(r => r.type === transportType);
    
    return filtered.length > 0 
      ? { price: filtered[0].price, provider: filtered[0].provider }
      : { price: null, provider: null };
  }

  calculateCostPerMile(origin, destination) {
    const routeKey = `${origin}-${destination}`;
    const routes = this.routeDatabase[routeKey];
    
    if (!routes) return null;

    const carRoute = routes.find(r => r.type === 'car');
    if (!carRoute) return null;

    return (carRoute.price / carRoute.distance).toFixed(2);
  }
}

module.exports = new GroundTransportService();
