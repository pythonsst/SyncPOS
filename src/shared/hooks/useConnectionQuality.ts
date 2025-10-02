import { useState, useEffect, useCallback } from "preact/hooks";
import type { ConnectionQuality } from "@/shared/types/common";
import { PERFORMANCE_CONSTANTS } from "@/shared/types/common";

/**
 * Custom hook for monitoring internet connection quality
 * @returns Current connection quality state
 */
export function useConnectionQuality(): ConnectionQuality {
  const [connectionQuality, setConnectionQuality] = useState<ConnectionQuality>('strong');

  const checkConnectionQuality = useCallback(async () => {
    if (!navigator.onLine) {
      setConnectionQuality('offline');
      return;
    }
    
    try {
      const start = performance.now();
      
      // Try to fetch a small resource to test connection
      const response = await fetch('/favicon.ico', { 
        method: 'HEAD',
        cache: 'no-cache',
        signal: AbortSignal.timeout(2000)
      });
      
      const duration = performance.now() - start;
      
      if (response.ok) {
        // Consider connection weak if it takes more than 1 second
        setConnectionQuality(duration > 1000 ? 'weak' : 'strong');
      } else {
        setConnectionQuality('weak');
      }
    } catch (error) {
      // Network error or timeout
      setConnectionQuality('weak');
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setConnectionQuality('strong');
      checkConnectionQuality(); // Verify actual quality
    };
    
    const handleOffline = () => {
      setConnectionQuality('offline');
    };
    
    // Set up event listeners
    addEventListener("online", handleOnline);
    addEventListener("offline", handleOffline);
    
    // Check connection quality periodically
    const qualityInterval = setInterval(
      checkConnectionQuality, 
      PERFORMANCE_CONSTANTS.CONNECTION_CHECK_INTERVAL
    );
    
    // Initial check
    checkConnectionQuality();
    
    return () => {
      removeEventListener("online", handleOnline);
      removeEventListener("offline", handleOffline);
      clearInterval(qualityInterval);
    };
  }, [checkConnectionQuality]);

  return connectionQuality;
}
