const flightService = require('./flightService');
const groundTransportService = require('./groundTransportService');
const GraphBuilder = require('./graphBuilder');
const PathFinder = require('../graph/PathFinder');

/**
 * RoutePlanner - Orchestrates the graph-based route optimization
 */
class RoutePlanner {
  constructor() {
    this.graphBuilder = new GraphBuilder(flightService, groundTransportService);
  }

  /**
   * Find optimal routes using graph-based search
   */
  async findOptimalRoutes(searchParams) {
    const { 
      origin, 
      destination, 
      departureDate, 
      returnDate, 
      filters = {} 
    } = searchParams;

    console.log(`\n🔍 Finding routes: ${origin} → ${destination} on ${departureDate}`);

    try {
      // Step 1: Build the transportation graph
      const graph = await this.graphBuilder.buildGraph(
        origin,
        destination,
        departureDate,
        returnDate
      );

      // Step 2: Create pathfinder
      const pathFinder = new PathFinder(graph);

      // Step 3: Find paths with different optimization criteria
      const results = [];

      // Find cheapest paths
      const cheapestPaths = pathFinder.findPaths(origin, destination, {
        optimizeFor: 'price',
        maxResults: 3,
        maxPrice: filters.maxPrice || Infinity,
        maxDuration: filters.maxDuration || Infinity,
        maxLayovers: filters.maxLayovers !== undefined ? filters.maxLayovers : Infinity
      });
      results.push(...cheapestPaths.map(p => ({ ...p, optimizedFor: 'price' })));

      // Find fastest paths
      const fastestPaths = pathFinder.findPaths(origin, destination, {
        optimizeFor: 'duration',
        maxResults: 2,
        maxPrice: filters.maxPrice || Infinity,
        maxDuration: filters.maxDuration || Infinity,
        maxLayovers: filters.maxLayovers !== undefined ? filters.maxLayovers : Infinity
      });
      results.push(...fastestPaths.map(p => ({ ...p, optimizedFor: 'duration' })));

      // Find most convenient paths
      const convenientPaths = pathFinder.findPaths(origin, destination, {
        optimizeFor: 'convenience',
        maxResults: 2,
        maxPrice: filters.maxPrice || Infinity,
        maxDuration: filters.maxDuration || Infinity,
        maxLayovers: filters.maxLayovers !== undefined ? filters.maxLayovers : Infinity
      });
      results.push(...convenientPaths.map(p => ({ ...p, optimizedFor: 'convenience' })));

      // Remove duplicates and add explanations
      const uniqueRoutes = this.deduplicateRoutes(results);
      const enrichedRoutes = uniqueRoutes.map(route => this.enrichWithExplanation(route, uniqueRoutes));

      // Sort by user preference
      const sortedRoutes = this.sortRoutes(enrichedRoutes, filters.sortBy || 'price');

      console.log(`✅ Found ${sortedRoutes.length} unique routes\n`);

      return sortedRoutes;

    } catch (error) {
      console.error('Route planning error:', error);
      return [];
    }
  }

  /**
   * Remove duplicate routes
   */
  deduplicateRoutes(routes) {
    const seen = new Set();
    return routes.filter(route => {
      const key = route.nodes.join('→');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  /**
   * Add explanation to route
   */
  enrichWithExplanation(route, allRoutes) {
    const explanations = [];
    
    // Find best values across all routes
    const cheapest = Math.min(...allRoutes.map(r => r.summary.totalPrice));
    const fastest = Math.min(...allRoutes.map(r => r.summary.totalDuration));
    
    // Check if this is the cheapest
    if (route.summary.totalPrice === cheapest) {
      explanations.push('💰 Cheapest option available');
    }
    
    // Check if this is the fastest
    if (route.summary.totalDuration === fastest) {
      explanations.push('⚡ Fastest option available');
    }
    
    // Multi-modal explanation
    if (route.summary.isMultiModal) {
      const directFlightRoute = allRoutes.find(r => 
        !r.summary.isMultiModal && 
        r.summary.transportTypes.includes('flight')
      );
      
      if (directFlightRoute && route.summary.totalPrice < directFlightRoute.summary.totalPrice) {
        const savings = directFlightRoute.summary.totalPrice - route.summary.totalPrice;
        explanations.push(
          `🚗 Saves $${savings.toFixed(0)} by combining ${route.summary.transportTypes.join(' + ')}`
        );
      }
    }
    
    // Direct flight
    if (route.segments.length === 1 && route.segments[0].type === 'flight') {
      explanations.push('✈️ Direct flight - no transfers');
    }
    
    // Layover info
    if (route.summary.totalLayovers === 0) {
      explanations.push('🎯 No layovers');
    } else if (route.summary.totalLayovers === 1) {
      explanations.push('🔄 1 layover');
    } else {
      explanations.push(`🔄 ${route.summary.totalLayovers} layovers`);
    }
    
    // Duration
    explanations.push(`⏱️ Total time: ${route.summary.totalDurationFormatted}`);
    
    return {
      ...route,
      id: this.generateRouteId(route),
      explanation: explanations.join(' • '),
      explanationList: explanations,
      recommendation: this.getRecommendation(route, allRoutes)
    };
  }

  /**
   * Get recommendation badge for route
   */
  getRecommendation(route, allRoutes) {
    const cheapest = Math.min(...allRoutes.map(r => r.summary.totalPrice));
    const fastest = Math.min(...allRoutes.map(r => r.summary.totalDuration));
    
    if (route.summary.totalPrice === cheapest && route.summary.totalDuration === fastest) {
      return 'BEST OVERALL';
    }
    if (route.summary.totalPrice === cheapest) {
      return 'BEST VALUE';
    }
    if (route.summary.totalDuration === fastest) {
      return 'FASTEST';
    }
    if (route.summary.totalLayovers === 0) {
      return 'MOST CONVENIENT';
    }
    return null;
  }

  /**
   * Generate unique route ID
   */
  generateRouteId(route) {
    return `route_${route.nodes.join('-')}_${route.summary.totalPrice}`;
  }

  /**
   * Sort routes by criteria
   */
  sortRoutes(routes, sortBy) {
    const sortFunctions = {
      'price': (a, b) => a.summary.totalPrice - b.summary.totalPrice,
      'cheapest': (a, b) => a.summary.totalPrice - b.summary.totalPrice,
      'duration': (a, b) => a.summary.totalDuration - b.summary.totalDuration,
      'fastest': (a, b) => a.summary.totalDuration - b.summary.totalDuration,
      'convenience': (a, b) => a.summary.totalConvenience - b.summary.totalConvenience,
      'fewest-layovers': (a, b) => a.summary.totalLayovers - b.summary.totalLayovers
    };
    
    const sortFn = sortFunctions[sortBy] || sortFunctions['price'];
    return [...routes].sort(sortFn);
  }
}

module.exports = new RoutePlanner();
