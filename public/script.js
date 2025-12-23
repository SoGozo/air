// Use dynamic API URL - works for both local and deployed
const API_BASE = window.location.origin + '/api';

// DOM elements
const searchForm = document.getElementById('searchForm');
const loading = document.getElementById('loading');
const error = document.getElementById('error');
const resultsSection = document.getElementById('resultsSection');
const routesList = document.getElementById('routesList');
const emptyState = document.getElementById('emptyState');

// Set minimum date to today
const today = new Date().toISOString().split('T')[0];
document.getElementById('departureDate').setAttribute('min', today);

// Transport emojis
const transportEmojis = {
  flight: '✈️',
  bus: '🚌',
  train: '🚆',
  car: '🚗',
  rideshare: '🚗'
};

// Search form handler
searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const origin = document.getElementById('origin').value.trim().toUpperCase();
  const destination = document.getElementById('destination').value.trim().toUpperCase();
  const departureDate = document.getElementById('departureDate').value;
  const sortBy = document.getElementById('sortBy').value;

  console.log('Searching:', { origin, destination, departureDate, sortBy });

  // Validation
  if (!origin || !destination || !departureDate) {
    showError('Please fill in all fields');
    return;
  }

  if (origin === destination) {
    showError('Origin and destination must be different');
    return;
  }

  // Show loading
  hideAll();
  loading.style.display = 'flex';

  try {
    const response = await fetch(`${API_BASE}/search-routes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        origin,
        destination,
        departureDate,
        sortBy,
        filters: {}
      })
    });

    console.log('Response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Search failed: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log('Response data:', data);

    if (!data.success) {
      throw new Error(data.error || 'Search failed');
    }

    if (!data.results || data.results.totalRoutes === 0) {
      hideAll();
      emptyState.style.display = 'block';
      return;
    }

    displayRoutes(data.results.routes);

  } catch (err) {
    console.error('Search error:', err);
    showError(err.message || 'Failed to search routes');
  } finally {
    loading.style.display = 'none';
  }
});

// Display routes
function displayRoutes(routes) {
  console.log('Displaying', routes.length, 'routes');
  
  hideAll();
  resultsSection.style.display = 'block';
  routesList.innerHTML = '';

  routes.forEach((route, index) => {
    const card = createRouteCard(route);
    routesList.appendChild(card);
  });
}

// Create route card
function createRouteCard(route) {
  const card = document.createElement('div');
  card.className = 'route-card';

  // Build segments HTML
  const segmentsHTML = route.segments.map(seg => {
    const icon = transportEmojis[seg.type] || '→';
    const provider = seg.provider || seg.airline || 'Unknown';
    
    return `
      <div class="segment">
        <div class="segment-icon">${icon}</div>
        <div class="segment-info">
          <div class="segment-route">${seg.from} → ${seg.to}</div>
          <div class="segment-details">${provider} • ${seg.departure} - ${seg.arrival}</div>
        </div>
        <div class="segment-cost">$${seg.price.toFixed(2)}</div>
      </div>
    `;
  }).join('');

  // Build card
  card.innerHTML = `
    <div class="route-header">
      <div class="route-path">${route.nodes.join(' → ')}</div>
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

    <div class="segments">
      <div class="segments-title">Route Breakdown</div>
      ${segmentsHTML}
    </div>
  `;

  return card;
}

// Show error
function showError(message) {
  hideAll();
  error.textContent = message;
  error.style.display = 'block';
}

// Hide all sections
function hideAll() {
  loading.style.display = 'none';
  error.style.display = 'none';
  resultsSection.style.display = 'none';
  emptyState.style.display = 'none';
}

console.log('✅ Frontend script loaded');
console.log('API Base URL:', API_BASE);