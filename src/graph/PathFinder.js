/**
 * PathFinder - Implements multiple graph algorithms for route optimization
 */
class PathFinder {
  constructor(graph) {
    this.graph = graph;
  }

  /**
   * Find paths using multiple algorithms
   */
  findPaths(origin, destination, options = {}) {
    const {
      optimizeFor = 'price',
      maxResults = 5,
      maxPrice = Infinity,
      maxDuration = Infinity,
      maxLayovers = Infinity
    } = options;

    const constraints = { maxPrice, maxDuration, maxLayovers };

    let paths = [];

    // Use appropriate algorithm based on optimization criteria
    if (optimizeFor === 'price') {
      paths = this.dijkstra(origin, destination, 'price', constraints);
    } else if (optimizeFor === 'duration') {
      paths = this.dijkstra(origin, destination, 'duration', constraints);
    } else if (optimizeFor === 'convenience') {
      paths = this.multiCriteria(origin, destination, constraints);
    }

    return paths.slice(0, maxResults);
  }

  /**
   * Dijkstra's Algorithm - Find cheapest/fastest single path
   * Time: O(E log V) with binary heap
   */
  dijkstra(origin, destination, criterion = 'price', constraints = {}) {
    const distances = new Map();
    const previous = new Map();
    const unvisited = new Set();
    const nodes = this.graph.getNodes();

    // Initialize distances
    nodes.forEach(node => {
      distances.set(node, criterion === 'price' ? Infinity : Infinity);
      previous.set(node, null);
      unvisited.add(node);
    });
    distances.set(origin, 0);

    while (unvisited.size > 0) {
      // Find unvisited node with minimum distance
      let current = null;
      let minDist = Infinity;
      
      for (const node of unvisited) {
        if (distances.get(node) < minDist) {
          minDist = distances.get(node);
          current = node;
        }
      }

      if (current === null || minDist === Infinity) break;

      unvisited.delete(current);

      // Check neighbors
      const edges = this.graph.getEdges(current);
      for (const edge of edges) {
        if (!unvisited.has(edge.to)) continue;

        const cost = criterion === 'price' ? edge.price : edge.duration;
        const newDist = distances.get(current) + cost;

        if (newDist < distances.get(edge.to)) {
          distances.set(edge.to, newDist);
          previous.set(edge.to, { node: current, edge });
        }
      }
    }

    // Reconstruct path
    const path = this.reconstructPath(origin, destination, previous);
    
    if (path.nodes.length === 0) return [];

    return [{
      nodes: path.nodes,
      segments: path.segments,
      summary: this.calculateSummary(path.segments),
      algorithm: 'Dijkstra'
    }];
  }

  /**
   * A* Algorithm - Find fastest route with heuristic
   * Time: O(E log V) - faster than Dijkstra with good heuristic
   */
  aStar(origin, destination, constraints = {}) {
    const openSet = new Map();
    const cameFrom = new Map();
    const gScore = new Map();
    const fScore = new Map();
    const nodes = this.graph.getNodes();

    // Initialize scores
    nodes.forEach(node => {
      gScore.set(node, Infinity);
      fScore.set(node, Infinity);
    });

    gScore.set(origin, 0);
    fScore.set(origin, this.heuristic(origin, destination));
    openSet.set(origin, fScore.get(origin));

    while (openSet.size > 0) {
      // Find node with lowest f score
      let current = null;
      let lowestF = Infinity;
      
      for (const [node, f] of openSet) {
        if (f < lowestF) {
          lowestF = f;
          current = node;
        }
      }

      if (current === destination) {
        const path = this.reconstructPathAStar(origin, destination, cameFrom);
        return [{
          nodes: path.nodes,
          segments: path.segments,
          summary: this.calculateSummary(path.segments),
          algorithm: 'A*'
        }];
      }

      openSet.delete(current);

      // Check neighbors
      const edges = this.graph.getEdges(current);
      for (const edge of edges) {
        const tentativeG = gScore.get(current) + edge.duration;

        if (tentativeG < gScore.get(edge.to)) {
          cameFrom.set(edge.to, { node: current, edge });
          gScore.set(edge.to, tentativeG);
          fScore.set(edge.to, tentativeG + this.heuristic(edge.to, destination));
          
          if (!openSet.has(edge.to)) {
            openSet.set(edge.to, fScore.get(edge.to));
          }
        }
      }
    }

    return [];
  }

  /**
   * Multi-Criteria Optimization - Pareto frontier
   * Returns all non-dominated solutions (balanced routes)
   * Time: O(V * E * log(V))
   */
  multiCriteria(origin, destination, constraints = {}) {
    const paths = [];
    const visited = new Set();

    // DFS to find diverse paths
    this.dfsMultiCriteria(
      origin,
      destination,
      [],
      0, // totalPrice
      0, // totalDuration
      0, // totalLayovers
      visited,
      paths,
      constraints
    );

    // Filter to Pareto frontier (non-dominated solutions)
    const paretoFrontier = this.getParetoFrontier(paths);

    // Sort by overall convenience score
    return paretoFrontier.sort((a, b) => {
      const scoreA = this.convenienceScore(a.summary);
      const scoreB = this.convenienceScore(b.summary);
      return scoreA - scoreB;
    });
  }

  /**
   * DFS for multi-criteria optimization
   */
  dfsMultiCriteria(current, destination, segments, totalPrice, totalDuration, totalLayovers, visited, paths, constraints) {
    if (current === destination && segments.length > 0) {
      paths.push({
        nodes: segments.map(s => s.from).concat(destination),
        segments,
        summary: {
          totalPrice,
          totalDuration,
          totalLayovers,
          totalDurationFormatted: this.formatDuration(totalDuration),
          isMultiModal: new Set(segments.map(s => s.type)).size > 1,
          transportTypes: [...new Set(segments.map(s => s.type))],
          totalConvenience: totalLayovers + (totalDuration / 3600)
        }
      });
      return;
    }

    if (current === destination) return;

    // Check constraints
    if (totalPrice > constraints.maxPrice) return;
    if (totalDuration > constraints.maxDuration) return;
    if (totalLayovers > constraints.maxLayovers) return;

    // Explore neighbors
    const edges = this.graph.getEdges(current);
    for (const edge of edges) {
      const next = edge.to;

      if (!visited.has(next) || totalDuration < 86400) {
        visited.add(next);

        this.dfsMultiCriteria(
          next,
          destination,
          [...segments, edge],
          totalPrice + (edge.price || 0),
          totalDuration + (edge.duration || 0),
          totalLayovers + (edge.layovers || 0),
          visited,
          paths,
          constraints
        );

        visited.delete(next);
      }
    }
  }

  /**
   * Get Pareto frontier - non-dominated solutions
   */
  getParetoFrontier(paths) {
    if (paths.length === 0) return [];

    const frontier = [];

    for (const path of paths) {
      let dominated = false;

      for (const other of frontier) {
        // Check if other dominates path (better on all criteria)
        if (
          other.summary.totalPrice <= path.summary.totalPrice &&
          other.summary.totalDuration <= path.summary.totalDuration &&
          other.summary.totalLayovers <= path.summary.totalLayovers &&
          (other.summary.totalPrice < path.summary.totalPrice ||
           other.summary.totalDuration < path.summary.totalDuration ||
           other.summary.totalLayovers < path.summary.totalLayovers)
        ) {
          dominated = true;
          break;
        }
      }

      if (!dominated) {
        // Remove any solutions dominated by this one
        frontier.push(path);
      }
    }

    return frontier;
  }

  /**
   * Reconstruct path from previous nodes
   */
  reconstructPath(origin, destination, previous) {
    const nodes = [];
    const segments = [];
    let current = destination;

    while (current !== null) {
      nodes.unshift(current);
      const prev = previous.get(current);
      if (prev) {
        segments.unshift(prev.edge);
        current = prev.node;
      } else {
        current = null;
      }
    }

    if (nodes[0] !== origin) return { nodes: [], segments: [] };

    return { nodes, segments };
  }

  /**
   * Reconstruct path for A* algorithm
   */
  reconstructPathAStar(origin, destination, cameFrom) {
    const nodes = [];
    const segments = [];
    let current = destination;

    while (current !== null) {
      nodes.unshift(current);
      const prev = cameFrom.get(current);
      if (prev) {
        segments.unshift(prev.edge);
        current = prev.node;
      } else {
        current = null;
      }
    }

    if (nodes[0] !== origin) return { nodes: [], segments: [] };

    return { nodes, segments };
  }

  /**
   * Calculate summary of path segments
   */
  calculateSummary(segments) {
    const totalPrice = segments.reduce((sum, s) => sum + (s.price || 0), 0);
    const totalDuration = segments.reduce((sum, s) => sum + (s.duration || 0), 0);
    const totalLayovers = segments.reduce((sum, s) => sum + (s.layovers || 0), 0);
    const totalDurationFormatted = this.formatDuration(totalDuration);
    const isMultiModal = new Set(segments.map(s => s.type)).size > 1;
    const transportTypes = [...new Set(segments.map(s => s.type))];
    const totalConvenience = totalLayovers + (totalDuration / 3600);

    return {
      totalPrice,
      totalDuration,
      totalLayovers,
      totalDurationFormatted,
      isMultiModal,
      transportTypes,
      totalConvenience
    };
  }

  /**
   * Heuristic function for A* algorithm
   */
  heuristic(node, destination) {
    // Simple heuristic using ASCII values
    return Math.abs(node.charCodeAt(0) - destination.charCodeAt(0));
  }

  /**
   * Convenience score for multi-criteria optimization
   */
  convenienceScore(summary) {
    return summary.totalLayovers + (summary.totalDuration / 3600);
  }

  /**
   * Format duration in hours and minutes
   */
  formatDuration(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  }
}

module.exports = PathFinder;