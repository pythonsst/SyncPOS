import { useState, useCallback } from "preact/hooks";
import type { PerformanceMetrics } from "@/shared/types/common";

/**
 * Custom hook for monitoring performance metrics
 * @returns Object with metrics and measureTime function
 */
export function usePerformanceMonitor() {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    searchTime: 0,
    renderTime: 0,
    cartOperationTime: 0
  });
  
  const measureTime = useCallback(<T>(operation: keyof PerformanceMetrics, fn: () => T | Promise<T>): T | Promise<T> => {
    const start = performance.now();
    
    const finish = () => {
      const end = performance.now();
      const duration = end - start;
      
      setMetrics(prev => ({
        ...prev,
        [operation]: duration
      }));
      
      // Log slow operations in development
      if (import.meta.env.DEV && duration > 100) {
        console.warn(`Slow ${operation}: ${duration.toFixed(2)}ms`);
      }
    };
    
    const result = fn();
    
    // Handle both sync and async functions
    if (result instanceof Promise) {
      return result.finally(finish);
    } else {
      finish();
      return result;
    }
  }, []);
  
  const resetMetrics = useCallback(() => {
    setMetrics({
      searchTime: 0,
      renderTime: 0,
      cartOperationTime: 0
    });
  }, []);
  
  return { 
    metrics, 
    measureTime, 
    resetMetrics 
  };
}
