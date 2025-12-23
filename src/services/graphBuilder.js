const Graph = require('../graph/Graph');

/**
 * GraphBuilder - Constructs transportation graph from flight and ground transport data
 */
class GraphBuilder {
  constructor(flightService, groundTransportService) {
    this.flightService = flightService;
    this.groundTransportService = groundTransportService;
    this.airports = ['LBB', 'DFW', 'LAX', 'SFO']; // Add all possible airports
  }

  /**
   * Build complete transportation graph
   */
  async buildGraph(origin, destination, departureDate, returnDate) {
    const graph = new Graph();

    try {
      console.log(`   🔨 Building graph...`);

      // Search between ALL airport pairs to build comprehensive network
      for (let i = 0; i < this.airports.length; i++) {
        for (let j = 0; j < this.airports.length; j++) {
          if (i === j) continue; // Skip same airport

          const from = this.airports[i];
          const to = this.airports[j];

          // Add flight routes
          const flights = await this.flightService.searchFlights(from, to, departureDate);
          flights.forEach(flight => {
            graph.addEdge(from, to, {
              type: 'flight',
              price: flight.price,
              duration: flight.duration,
              airline: flight.airline,
              departure: flight.departure,
              arrival: flight.arrival,
              layovers: flight.layovers || 0
            });
          });

          // Add ground transport routes
          const groundRoutes = await this.groundTransportService.searchRoutes(from, to, departureDate);
          groundRoutes.forEach(route => {
            graph.addEdge(from, to, {
              type: route.type,
              price: route.price,
              duration: route.duration,
              provider: route.provider,
              departure: route.departure,
              arrival: route.arrival,
              layovers: 0
            });
          });
        }
      }

      console.log(`   ✅ Graph built: ${graph.getNodes().length} nodes, ${graph.edges.length} edges`);
      return graph;

    } catch (error) {
      console.error('Error building graph:', error);
      throw error;
    }
  }
}

module.exports = GraphBuilder;
