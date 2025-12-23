const API_BASE = 'http://localhost:3000/api';

// DOM Elements
const searchForm = document.getElementById('searchForm');
const analyzeForm = document.getElementById('analyzeForm');
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const resultsSection = document.getElementById('resultsSection');
const routesList = document.getElementById('routesList');
const emptyState = document.getElementById('emptyState');

// Set minimum date to today
const today = new Date().toISOString().split('T')[0];
document.getElementById('departureDate').setAttribute('min', today);
document.getElementById('analyzeDate').setAttribute('min', today);

// ===== TAB NAVIGATION =====
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.remove('active');
    });
    document.getElementById(`${tab}Tab`).classList.add('active');
  });
});

// ===== FILTERS =====
document.getElementById('toggleFilters').addEventListener('click', () => {
  const panel = document.getElementById('filtersPanel');
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
});

['maxBudget', 'maxTravelTime', 'maxLayovers', 'directOnly', 'avoidOvernightFlights', 'earlyDeparture'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('change', updateFilterSummary);
});

function updateFilterSummary() {
  const filters = getFiltersFromUI();
  const summary = describeFilters(filters);
  
  const summaryEl = document.getElementById('filterSummary');
  if (summary.length > 0) {
    summaryEl.innerHTML = `<strong>Active filters:</strong> ${summary.join(' • ')}`;
  } else {
    summaryEl.innerHTML = '';
  }
}

function getFiltersFromUI() {
  const maxBudget = document.getElementById('maxBudget').value;
  const maxTravelTime = document.getElementById('maxTravelTime').value;
  const maxLayovers = document.getElementById('maxLayovers').value;

  return {
    maxBudget: maxBudget ? parseFloat(maxBudget) : undefined,
    maxTravelTime: maxTravelTime ? parseInt(maxTravelTime) * 3600 : undefined,
    maxLayovers: maxLayovers !== '' ? parseInt(maxLayovers) : undefined,
    directOnly: document.getElementById('directOnly').checked,
    avoidOvernightFlights: document.getElementById('avoidOvernightFlights').checked,
    earlyDeparture: document.getElementById('earlyDeparture').checked
  };
}

function describeFilters(filters) {
  const descriptions = [];

  if (filters.maxBudget) descriptions.push(`Budget: $${filters.maxBudget}`);
  if (filters.maxTravelTime) descriptions.push(`Travel: ${(filters.maxTravelTime / 3600).toFixed(1)}h`);
  if (filters.maxLayovers !== undefined) descriptions.push(`Layovers: ${filters.maxLayovers}`);
  if (filters.directOnly) descriptions.push('Direct only');
  if (filters.avoidOvernightFlights) descriptions.push('No overnight');
  if (filters.earlyDeparture) descriptions.push('Early departure');

  return descriptions;
}

// ===== SEARCH ROUTES =====
searchForm.addEventListener('submit', handleSearch);

async function handleSearch(e) {
  e.preventDefault();

  const origin = document.getElementById('origin').value.toUpperCase();
  const destination = document.getElementById('destination').value.toUpperCase();
  const departureDate = document.getElementById('departureDate').value;
  const sortBy = document.getElementById('sortBy').value;
  const filters = getFiltersFromUI();

  if (!origin || !destination || !departureDate) {
    showError('Please fill in all fields');
    return;
  }

  if (origin === destination) {
    showError('Origin and destination cannot be the same');
    return;
  }

  hideAll();
  loading.style.display = 'flex';

  try {
    const response = await fetch(`${API_BASE}/search-routes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin,
        destination,
        departureDate,
        sortBy,
        filters
      })
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(data.error || 'Search failed');
    }

    if (data.results.totalRoutes === 0) {
      hideAll();
      emptyState.style.display = 'block';
    } else {
      displayRoutes(data.results.routes);
    }

  } catch (err) {
    console.error('Search error:', err);
    showError(err.message || 'Failed to search routes. Please try again.');
  } finally {
    loading.style.display = 'none';
  }
}

function displayRoutes(routes) {
  hideAll();
  resultsSection.style.display = 'block';
  routesList.innerHTML = '';

  routes.forEach((route) => {
    const card = createRouteCard(route);
    routesList.appendChild(card);
  });
}

function createRouteCard(route) {
  const card = document.createElement('div');
  card.className = 'route-card';

  const transportEmojis = {
    flight: '✈️',
    bus: '🚌',
    train: '🚆',
    car: '🚗',
    rideshare: '🚗'
  };

  const recommendationClass = route.recommendation
    ? route.recommendation.toLowerCase().replace(/ /g, '-')
    : '';

  const segmentsHTML = route.segments.map(seg => `
    <div class="segment">
      <div class="segment-icon">${transportEmojis[seg.type] || '→'}</div>
      <div class="segment-info">
        <div class="segment-route">${seg.from} → ${seg.to}</div>
        <div class="segment-details">
          ${seg.provider} • ${seg.departure} - ${seg.arrival}
        </div>
      </div>
      <div class="segment-cost">$${seg.price.toFixed(2)}</div>
    </div>
  `).join('');

  card.innerHTML = `
    <div class="route-header">
      <div>
        <div class="route-path">
          ${route.nodes.join(' → ')}
        </div>
        ${route.recommendation ? `
          <span class="route-recommendation ${recommendationClass}">
            ${route.recommendation}
          </span>
        ` : ''}
      </div>
      <div class="route-price">$${route.summary.totalPrice.toFixed(2)}</div>
    </div>

    <div class="route-summary">
      <div class="summary-item">
        <div class="summary-label">Duration</div>
        <div class="summary-value">${route.summary.totalDurationFormatted}</div>
      </div>
      <div class="summary-item">
        <div class="summary-label">Segments</div>
        <div class="summary-value">${route.segments.length}</div>
      </div>
      <div class="summary-item">
        <div class="summary-label">Transport</div>
        <div class="summary-value">${route.summary.transportTypes.join(', ')}</div>
      </div>
      ${route.summary.totalLayovers > 0 ? `
        <div class="summary-item">
          <div class="summary-label">Layovers</div>
          <div class="summary-value">${route.summary.totalLayovers}</div>
        </div>
      ` : ''}
    </div>

    <div class="explanation">${route.explanation}</div>

    <div class="segments">
      <div class="segments-title">Route Breakdown</div>
      ${segmentsHTML}
    </div>
  `;

  return card;
}

// ===== PRICE ANALYSIS =====
analyzeForm.addEventListener('submit', handleAnalyze);

async function handleAnalyze(e) {
  e.preventDefault();

  const origin = document.getElementById('analyzeOrigin').value.toUpperCase();
  const destination = document.getElementById('analyzeDestination').value.toUpperCase();
  const departureDate = document.getElementById('analyzeDate').value;
  const days = parseInt(document.getElementById('analyzeDays').value);

  if (!origin || !destination || !departureDate) {
    showAnalysisError('Please fill in all fields');
    return;
  }

  document.getElementById('analysisLoading').style.display = 'flex';
  document.getElementById('analysisResults').style.display = 'none';
  document.getElementById('analysisError').style.display = 'none';

  try {
    const response = await fetch(`${API_BASE}/analyze-prices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origin,
        destination,
        departureDate,
        days
      })
    });

    if (!response.ok) throw new Error(`API error: ${response.status}`);

    const data = await response.json();

    if (!data.success) throw new Error(data.error || 'Analysis failed');

    displayAnalysis(data.analysis);

  } catch (err) {
    console.error('Analysis error:', err);
    showAnalysisError(err.message || 'Failed to analyze prices');
  } finally {
    document.getElementById('analysisLoading').style.display = 'none';
  }
}

function displayAnalysis(analysis) {
  const recsHTML = analysis.recommendations.map(rec => `
    <div class="recommendation-card">
      <div class="rec-icon">${getRecommendationIcon(rec.type)}</div>
      <div class="rec-content">
        <div class="rec-title">${rec.type}</div>
        <div class="rec-message">${rec.message}</div>
        ${rec.savingsAmount ? `<div class="rec-savings">Saves: $${rec.savingsAmount}</div>` : ''}
      </div>
    </div>
  `).join('');

  document.getElementById('recommendations').innerHTML = recsHTML;

  const calHTML = analysis.calendar.map(day => `
    <div class="calendar-day ${day.priceLevel.toLowerCase()}">
      <div class="day-date">${day.date}</div>
      <div class="day-name">${day.day.substring(0, 3)}</div>
      <div class="day-price">${day.emoji} $${day.price}</div>
      <div class="day-options">${day.options} options</div>
    </div>
  `).join('');

  document.getElementById('priceCalendar').innerHTML = `
    <div class="calendar-title">Price Calendar</div>
    <div class="calendar-grid">${calHTML}</div>
  `;

  const trendsHTML = analysis.trends.map(trend => `
    <div class="trend-item">
      <div class="trend-dates">${trend.from} → ${trend.to}</div>
      <div class="trend-change ${trend.priceChange > 0 ? 'up' : 'down'}">
        ${trend.description}
      </div>
    </div>
  `).join('');

  document.getElementById('trends').innerHTML = `
    <div class="trends-title">Price Trends</div>
    ${trendsHTML}
  `;

  document.getElementById('analysisResults').style.display = 'block';
}

function getRecommendationIcon(type) {
  const icons = {
    'BEST_DAY': '🟢',
    'AVOID_DAY': '🔴',
    'SAVINGS': '💵',
    'DAY_PATTERN': '📊'
  };
  return icons[type] || '•';
}

// ===== UTILITIES =====
function showError(message) {
  hideAll();
  error.textContent = message;
  error.style.display = 'block';
}

function showAnalysisError(message) {
  document.getElementById('analysisError').textContent = message;
  document.getElementById('analysisError').style.display = 'block';
}

function hideAll() {
  loading.style.display = 'none';
  error.style.display = 'none';
  resultsSection.style.display = 'none';
  emptyState.style.display = 'none';
}