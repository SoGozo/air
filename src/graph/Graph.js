/**
 * Graph - Represents transportation network as directed graph
 */
class Graph {
  constructor() {
    this.nodes = new Map();
    this.edges = [];
  }

  /**
   * Add edge between two nodes
   */
  addEdge(from, to, data) {
    // Add nodes if not exist
    if (!this.nodes.has(from)) {
      this.nodes.set(from, []);
    }
    if (!this.nodes.has(to)) {
      this.nodes.set(to, []);
    }

    // Add edge
    const edge = { from, to, ...data };
    this.edges.push(edge);
    this.nodes.get(from).push(edge);
  }

  /**
   * Get all edges from a node
   */
  getEdges(node) {
    return this.nodes.get(node) || [];
  }

  /**
   * Get all nodes
   */
  getNodes() {
    return Array.from(this.nodes.keys());
  }

  /**
   * Check if node exists
   */
  hasNode(node) {
    return this.nodes.has(node);
  }

  /**
   * Visualize graph structure (for debugging)
   */
  visualize() {
    console.log('\n📊 Graph Visualization:\n');
    
    for (const [node, outEdges] of this.nodes.entries()) {
      console.log(`${node}`);
      
      outEdges.forEach((edge, index) => {
        const isLast = index === outEdges.length - 1;
        const prefix = isLast ? '└──' : '├──';
        const connector = isLast ? '    ' : '│   ';
        
        const modeEmoji = {
          'flight': '✈️',
          'car': '🚗',
          'bus': '🚌',
          'train': '🚆',
          'rideshare': '🚗'
        }[edge.type] || '→';
        
        console.log(
          `${prefix}(${edge.type} $${edge.price}, ${this.formatDuration(edge.duration)}) ──> ${edge.to}`
        );
      });
      
      console.log('');
    }
  }

  /**
   * Get graph statistics
   */
  getStats() {
    const stats = {
      totalNodes: this.nodes.size,
      totalEdges: this.edges.length,
      transportModes: new Set(this.edges.map(e => e.type)),
      totalCost: this.edges.reduce((sum, e) => sum + (e.price || 0), 0),
      avgCost: 0,
      avgDuration: 0
    };

    if (stats.totalEdges > 0) {
      stats.avgCost = (stats.totalCost / stats.totalEdges).toFixed(2);
      const totalDuration = this.edges.reduce((sum, e) => sum + (e.duration || 0), 0);
      stats.avgDuration = this.formatDuration(totalDuration / stats.totalEdges);
    }

    return stats;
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

module.exports = Graph;
