const routePlanner = require('../services/routePlanner');
const priceAnalyzer = require('../services/priceAnalyzer');

exports.searchRoutes = async (req, res) => {
  try {
    const {
      origin,
      destination,
      departureDate,
      returnDate,
      filters = {}
    } = req.body;

    // Validate input
    if (!origin || !destination || !departureDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        required: ['origin', 'destination', 'departureDate'],
        example: {
          origin: 'Lubbock',
          destination: 'Delhi',
          departureDate: '2025-03-15',
          filters: {
            sortBy: 'cheapest',
            maxPrice: 1500,
            maxLayovers: 2
          }
        }
      });
    }

    const routes = await routePlanner.findOptimalRoutes({
      origin,
      destination,
      departureDate,
      returnDate,
      filters
    });

    // Format response
    const formattedRoutes = routes.map(route => ({
      id: route.id,
      recommendation: route.recommendation,
      summary: {
        totalPrice: route.summary.totalPrice,
        totalPriceFormatted: `$${route.summary.totalPrice.toFixed(2)}`,
        totalDuration: route.summary.totalDuration,
        totalDurationFormatted: route.summary.totalDurationFormatted,
        totalLayovers: route.summary.totalLayovers,
        transportTypes: route.summary.transportTypes,
        isMultiModal: route.summary.isMultiModal,
        segmentCount: route.summary.segmentCount
      },
      segments: route.segments,
      path: route.nodes.join(' → '),
      explanation: route.explanation,
      explanationList: route.explanationList
    }));

    res.json({
      success: true,
      search: {
        origin,
        destination,
        departureDate,
        returnDate,
        filters
      },
      results: {
        totalRoutes: formattedRoutes.length,
        routes: formattedRoutes
      },
      metadata: {
        searchedAt: new Date().toISOString(),
        algorithm: 'Dijkstra Multi-Criteria Shortest Path'
      }
    });

  } catch (error) {
    console.error('Route search error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to search routes',
      message: error.message
    });
  }
};

exports.getPriceCalendar = async (req, res) => {
  try {
    const { origin, destination, month, year } = req.query;

    if (!origin || !destination || !month || !year) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters',
        required: ['origin', 'destination', 'month', 'year']
      });
    }

    const calendar = await priceAnalyzer.generatePriceCalendar({
      origin,
      destination,
      month: parseInt(month),
      year: parseInt(year)
    });

    res.json({ 
      success: true, 
      calendar 
    });

  } catch (error) {
    console.error('Price calendar error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate price calendar',
      message: error.message
    });
  }
};
