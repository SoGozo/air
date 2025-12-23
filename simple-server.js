'ENDOFFILE'
const http = require('http');

class TransportGraph {
  constructor() {
    this.edges = [];
  }

  addEdge(from, to, type, price, duration) {
    this.edges.push({ from, to, type, price, duration });
  }

  findRoutes(origin, destination) {
    const paths = [];
    const queue = [[origin, [origin], [], 0, 0]];
    const visited = new Set();

    while (queue.length > 0 && paths.length < 5) {
      const [node, path, edges, cost, time] = queue.shift();
      
      if (node === destination) {
        paths.push({ path, edges, totalPrice: cost, totalDuration: time });
        continue;
      }

      const pathKey = path.join('-');
      if (visited.has(pathKey)) continue;
      visited.add(pathKey);

      for (const edge of this.edges) {
        if (edge.from === node && !path.includes(edge.to)) {
          queue.push([edge.to, [...path, edge.to], [...edges, edge], cost + edge.price, time + edge.duration]);
        }
      }
    }

    return paths.sort((a, b) => a.totalPrice - b.totalPrice);
  }
}

function buildGraph() {
  const graph = new TransportGraph();
  graph.addEdge('Lubbock', 'LBB', 'car', 10, 20);
  graph.addEdge('Lubbock', 'DFW', 'car', 72, 288);
  graph.addEdge('Lubbock', 'DFW', 'bus', 38, 411);
  graph.addEdge('LBB', 'DFW', 'flight', 150, 75);
  graph.addEdge('DFW', 'DEL', 'flight', 850, 1020);
  graph.addEdge('JFK', 'DEL', 'flight', 750, 900);
  graph.addEdge('DFW', 'JFK', 'flight', 250, 210);
  graph.addEdge('LAX', 'DEL', 'flight', 800, 1000);
  return graph;
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json');

  if (req.url === '/api/health' && req.method === 'GET') {
    res.writeHead(200);
    res.end(JSON.stringify({ status: 'ok', message: 'Server is running' }));
    return;
  }

  if (req.url === '/api/search' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      try {
        const { origin, destination } = JSON.parse(body);
        console.log(`\n🔍 ${origin} → ${destination}`);
        
        const graph = buildGraph();
        const routes = graph.findRoutes(origin, destination);
        
        const formatted = routes.map((r, i) => {
          const types = [...new Set(r.edges.map(e => e.type))];
          return {
            rank: i + 1,
            path: r.path.join(' → '),
            totalPrice: r.totalPrice,
            totalDuration: r.totalDuration,
            durationFormatted: `${Math.floor(r.totalDuration/60)}h ${r.totalDuration%60}m`,
            isMultiModal: types.length > 1,
            transportTypes: types,
            segments: r.edges,
            explanation: i === 0 ? '💰 Cheapest' : types.length > 1 ? `🚗 ${types.join('+')}` : '✈️'
          };
        });
        
        res.writeHead(200);
        res.end(JSON.stringify({ success: true, results: { count: formatted.length, routes: formatted } }));
      } catch (error) {
        res.writeHead(500);
        res.end(JSON.stringify({ success: false, error: error.message }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ error: 'Not found' }));
});

const PORT = 5000;
server.listen(PORT, () => {
  console.log('\n==================================================');
  console.log('🚀 Smart Travel Planner - WORKING!');
  console.log('==================================================');
  console.log(`\n📍 http://localhost:${PORT}`);
  console.log('\nEndpoints:');
  console.log('  GET  /api/health');
  console.log('  POST /api/search');
  console.log('\n==================================================\n');
});
ENDOFFILE

