const flightService = require('./flightService');
const { getDaysInMonth, format } = require('date-fns');

class PriceAnalyzer {
  async generatePriceCalendar(params) {
    const { origin, destination, month, year } = params;
    const daysInMonth = getDaysInMonth(new Date(year, month - 1));
    const calendar = [];

    console.log(`Generating price calendar for ${origin} to ${destination} - ${year}-${month}`);

    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month - 1, day);
      const dateStr = format(date, 'yyyy-MM-dd');

      try {
        const flights = await flightService.searchFlights(
          origin,
          destination,
          dateStr,
          null
        );

        if (flights.length > 0) {
          const cheapestFlight = flights.reduce((min, flight) => 
            flight.price < min.price ? flight : min,
            flights[0]
          );

          calendar.push({
            date: dateStr,
            price: cheapestFlight.price,
            available: true,
            isPeakDay: this.isPeakTravelDay(date)
          });
        } else {
          calendar.push({
            date: dateStr,
            price: null,
            available: false,
            isPeakDay: this.isPeakTravelDay(date)
          });
        }
      } catch (error) {
        calendar.push({
          date: dateStr,
          price: null,
          available: false,
          error: error.message
        });
      }
    }

    return this.analyzePriceTrends(calendar);
  }

  analyzePriceTrends(calendar) {
    const validPrices = calendar.filter(day => day.price !== null);
    
    if (validPrices.length === 0) {
      return calendar.map(day => ({ ...day, trend: null, savings: null }));
    }

    const avgPrice = validPrices.reduce((sum, day) => sum + day.price, 0) / validPrices.length;
    const minPrice = Math.min(...validPrices.map(day => day.price));

    return calendar.map(day => ({
      ...day,
      trend: day.price ? this.getPriceTrend(day.price, avgPrice, minPrice) : null,
      savings: day.price ? Math.round(avgPrice - day.price) : null
    }));
  }

  getPriceTrend(price, avgPrice, minPrice) {
    if (price <= minPrice * 1.1) return 'excellent';
    if (price <= avgPrice * 0.9) return 'good';
    if (price <= avgPrice * 1.1) return 'average';
    return 'expensive';
  }

  isPeakTravelDay(date) {
    const day = date.getDay();
    return day === 5 || day === 0 || day === 1;
  }
}

module.exports = new PriceAnalyzer();
