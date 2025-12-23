class RouteOptimizer {
  /**
   * Advanced ranking logic for routes
   * @param {Array} routes - List of routes
   * @param {Object} filters - Filter criteria
   */
  rankRoutes(routes, filters = {}) {
    const { sortBy = 'cheapest' } = filters;

    return routes.sort((a, b) => {
      switch (sortBy) {
        case 'cheapest':
          return a.summary.totalPrice - b.summary.totalPrice;
        case 'fastest':
          return a.summary.totalDuration - b.summary.totalDuration;
        case 'balanced':
          // Score = (Price * 0.6) + (Duration * 0.4)
          const scoreA = (a.summary.totalPrice * 0.6) + (a.summary.totalDuration * 0.4);
          const scoreB = (b.summary.totalPrice * 0.6) + (b.summary.totalDuration * 0.4);
          return scoreA - scoreB;
        default:
          return a.summary.totalPrice - b.summary.totalPrice;
      }
    });
  }
}

module.exports = new RouteOptimizer();
