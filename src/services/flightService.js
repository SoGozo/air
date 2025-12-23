const NodeCache = require('node-cache');
const apiConfig = require('../config/apiConfig');

const cache = new NodeCache({ stdTTL: apiConfig.cache.flightsTTL });

/**
 * Flight Service
 */
class FlightService {
  constructor() {
    this.flightDatabase = this.initializeFlightDatabase();
  }

  initializeFlightDatabase() {
    return {
      'LBB-DFW': [
        {
          origin: 'LBB',
          destination: 'DFW',
          airline: 'Southwest',
          flightNumber: 'SWA123',
          departure: '08:00',
          arrival: '09:15',
          duration: 4500,
          price: 120,
          layovers: 0
        }
      ],
      'DFW-LAX': [
        {
          origin: 'DFW',
          destination: 'LAX',
          airline: 'American Airlines',
          flightNumber: 'AA456',
          departure: '10:30',
          arrival: '12:45',
          duration: 14400,
          price: 180,
          layovers: 0
        },
        {
          origin: 'DFW',
          destination: 'LAX',
          airline: 'Southwest',
          flightNumber: 'SWA789',
          departure: '14:00',
          arrival: '16:30',
          duration: 14400,
          price: 150,
          layovers: 0
        }
      ],
      'LAX-SFO': [
        {
          origin: 'LAX',
          destination: 'SFO',
          airline: 'United',
          flightNumber: 'UA101',
          departure: '07:00',
          arrival: '08:45',
          duration: 6300,
          price: 95,
          layovers: 0
        },
        {
          origin: 'LAX',
          destination: 'SFO',
          airline: 'Southwest',
          flightNumber: 'SWA201',
          departure: '18:00',
          arrival: '19:45',
          duration: 6300,
          price: 85,
          layovers: 0
        }
      ],
      'LBB-LAX': [
        {
          origin: 'LBB',
          destination: 'LAX',
          airline: 'Southwest',
          flightNumber: 'SWA999',
          departure: '06:00',
          arrival: '10:00',
          duration: 14400,
          price: 250,
          layovers: 1
        }
      ],
      'LBB-SFO': [
        {
          origin: 'LBB',
          destination: 'SFO',
          airline: 'American Airlines',
          flightNumber: 'AA888',
          departure: '07:30',
          arrival: '12:30',
          duration: 18000,
          price: 400,
          layovers: 1
        }
      ]
    };
  }

  async searchFlights(origin, destination, departureDate) {
    const cacheKey = `flights_${origin}_${destination}_${departureDate}`;

    const cached = cache.get(cacheKey);
    if (cached) {
      console.log(`   ✓ Flights (cached)`);
      return cached;
    }

    try {
      const routeKey = `${origin}-${destination}`;

      if (this.flightDatabase[routeKey]) {
        const flights = this.flightDatabase[routeKey];
        cache.set(cacheKey, flights);
        console.log(`   ✓ Flights found: ${flights.length} options`);
        return flights;
      }

      return [];

    } catch (error) {
      console.error(`Flight search error (${origin}→${destination}):`, error.message);
      return [];
    }
  }
}

module.exports = new FlightService();
