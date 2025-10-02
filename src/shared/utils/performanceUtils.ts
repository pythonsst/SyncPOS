/**
 * Performance Utilities
 * 
 * Utilities for measuring and optimizing performance in the POS application.
 * Includes timing functions, memory monitoring, and performance benchmarks.
 */

export interface PerformanceMetrics {
  searchTime: number;
  renderTime: number;
  cartOperationTime: number;
  memoryUsage?: number;
  timestamp: number;
}

export class PerformanceMonitor {
  private metrics: PerformanceMetrics[] = [];
  private maxMetrics = 100; // Keep last 100 measurements
  
  /**
   * Measure the execution time of a function
   */
  measureTime<T>(operation: string, fn: () => T): T {
    const start = performance.now();
    const result = fn();
    const end = performance.now();
    const duration = end - start;
    
    this.recordMetric(operation, duration);
    
    // Log slow operations in development
    if (import.meta.env.DEV && duration > 100) {
      console.warn(`🐌 Slow ${operation}: ${duration.toFixed(2)}ms`);
    }
    
    return result;
  }
  
  /**
   * Measure async function execution time
   */
  async measureTimeAsync<T>(operation: string, fn: () => Promise<T>): Promise<T> {
    const start = performance.now();
    const result = await fn();
    const end = performance.now();
    const duration = end - start;
    
    this.recordMetric(operation, duration);
    
    if (import.meta.env.DEV && duration > 100) {
      console.warn(`🐌 Slow async ${operation}: ${duration.toFixed(2)}ms`);
    }
    
    return result;
  }
  
  /**
   * Record a performance metric
   */
  private recordMetric(operation: string, duration: number) {
    const metric: PerformanceMetrics = {
      searchTime: operation === 'search' ? duration : 0,
      renderTime: operation === 'render' ? duration : 0,
      cartOperationTime: operation === 'cartOperation' ? duration : 0,
      memoryUsage: this.getMemoryUsage(),
      timestamp: Date.now()
    };
    
    this.metrics.push(metric);
    
    // Keep only recent metrics
    if (this.metrics.length > this.maxMetrics) {
      this.metrics = this.metrics.slice(-this.maxMetrics);
    }
  }
  
  /**
   * Get current memory usage (if available)
   */
  private getMemoryUsage(): number | undefined {
    if ('memory' in performance) {
      return (performance as any).memory.usedJSHeapSize;
    }
    return undefined;
  }
  
  /**
   * Get performance statistics
   */
  getStats() {
    if (this.metrics.length === 0) {
      return {
        avgSearchTime: 0,
        avgRenderTime: 0,
        avgCartTime: 0,
        totalOperations: 0,
        slowOperations: 0
      };
    }
    
    const searchTimes = this.metrics.filter(m => m.searchTime > 0).map(m => m.searchTime);
    const renderTimes = this.metrics.filter(m => m.renderTime > 0).map(m => m.renderTime);
    const cartTimes = this.metrics.filter(m => m.cartOperationTime > 0).map(m => m.cartOperationTime);
    
    const avgSearchTime = searchTimes.length > 0 ? searchTimes.reduce((a, b) => a + b, 0) / searchTimes.length : 0;
    const avgRenderTime = renderTimes.length > 0 ? renderTimes.reduce((a, b) => a + b, 0) / renderTimes.length : 0;
    const avgCartTime = cartTimes.length > 0 ? cartTimes.reduce((a, b) => a + b, 0) / cartTimes.length : 0;
    
    const slowOperations = this.metrics.filter(m => 
      m.searchTime > 100 || m.renderTime > 100 || m.cartOperationTime > 100
    ).length;
    
    return {
      avgSearchTime: Number(avgSearchTime.toFixed(2)),
      avgRenderTime: Number(avgRenderTime.toFixed(2)),
      avgCartTime: Number(avgCartTime.toFixed(2)),
      totalOperations: this.metrics.length,
      slowOperations
    };
  }
  
  /**
   * Clear all metrics
   */
  clear() {
    this.metrics = [];
  }
  
  /**
   * Check if performance requirements are met
   */
  checkRequirements() {
    const stats = this.getStats();
    
    return {
      searchUnder100ms: stats.avgSearchTime < 100,
      renderUnder100ms: stats.avgRenderTime < 100,
      cartUnder100ms: stats.avgCartTime < 100,
      overallPerformance: stats.avgSearchTime < 100 && stats.avgRenderTime < 100 && stats.avgCartTime < 100,
      slowOperationRate: stats.totalOperations > 0 ? (stats.slowOperations / stats.totalOperations) * 100 : 0
    };
  }
}

/**
 * Debounce function for search optimization
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: number;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

/**
 * Throttle function for scroll optimization
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/**
 * Virtual scrolling utilities
 */
export interface VirtualScrollConfig {
  itemHeight: number;
  containerHeight: number;
  buffer: number;
  items: any[];
}

export function calculateVirtualItems(config: VirtualScrollConfig, scrollTop: number) {
  const { itemHeight, containerHeight, buffer, items } = config;
  
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - buffer);
  const endIndex = Math.min(
    items.length - 1,
    Math.ceil((scrollTop + containerHeight) / itemHeight) + buffer
  );
  
  const visibleItems = items.slice(startIndex, endIndex + 1);
  const totalHeight = items.length * itemHeight;
  const offsetY = startIndex * itemHeight;
  
  return {
    visibleItems,
    totalHeight,
    offsetY,
    startIndex,
    endIndex
  };
}

/**
 * Memory optimization utilities
 */
export function optimizeMemory() {
  // Force garbage collection if available (Chrome DevTools)
  if ((window as any).gc) {
    (window as any).gc();
  }
  
  // Clear any large cached objects
  if ('caches' in window) {
    caches.keys().then(names => {
      names.forEach(name => {
        if (name.includes('old') || name.includes('temp')) {
          caches.delete(name);
        }
      });
    });
  }
}

/**
 * Performance benchmark for catalog operations
 */
export async function benchmarkCatalogPerformance(itemCount: number = 1000) {
  const monitor = new PerformanceMonitor();
  
  // Generate test data
  const testItems = Array.from({ length: itemCount }, (_, i) => ({
    id: `item-${i}`,
    name: `Test Product ${i}`,
    price: Math.random() * 100,
    category: ['Breads', 'Cakes', 'Donuts', 'Pastries'][i % 4]
  }));
  
  // Test search performance
  const searchResults = monitor.measureTime('search', () => {
    return testItems.filter(item => 
      item.name.toLowerCase().includes('test') ||
      item.category.toLowerCase().includes('bread')
    );
  });
  
  // Test render performance (simulate)
  monitor.measureTime('render', () => {
    // Simulate DOM operations
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < Math.min(50, searchResults.length); i++) {
      const div = document.createElement('div');
      div.textContent = searchResults[i].name;
      fragment.appendChild(div);
    }
    return fragment;
  });
  
  // Test cart operations
  const cartOperations = 100;
  for (let i = 0; i < cartOperations; i++) {
    monitor.measureTime('cartOperation', () => {
      // Simulate cart state update
      const cart = new Map();
      cart.set(`item-${i}`, Math.floor(Math.random() * 5) + 1);
      return cart.size;
    });
  }
  
  const stats = monitor.getStats();
  const requirements = monitor.checkRequirements();
  
  return {
    itemCount,
    stats,
    requirements,
    passed: requirements.overallPerformance && requirements.slowOperationRate < 5
  };
}

// Global performance monitor instance
export const globalPerformanceMonitor = new PerformanceMonitor();
