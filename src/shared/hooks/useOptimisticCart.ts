import { useState, useCallback } from "preact/hooks";
import { addToCart, decFromCart, qtyOf } from "@/app/state/cart.signal";
import type { OptimisticCartState } from "@/shared/types/common";

/**
 * Custom hook for optimistic cart operations
 * @returns Object with cart state and handlers
 */
export function useOptimisticCart() {
  const [optimisticCart, setOptimisticCart] = useState<OptimisticCartState>({});

  const handleAddToCart = useCallback((productId: string) => {
    const start = performance.now();
    
    // Immediate UI update
    setOptimisticCart(prev => ({
      ...prev,
      [productId]: {
        quantity: (prev[productId]?.quantity || qtyOf(productId)) + 1,
        timestamp: Date.now()
      }
    }));
    
    // Actual cart update (async)
    setTimeout(() => {
      addToCart(productId);
      
      // Clean up optimistic state after delay
      setTimeout(() => {
        setOptimisticCart(prev => {
          const { [productId]: removed, ...rest } = prev;
          return rest;
        });
      }, 1000);
    }, 0);
    
    // Performance monitoring
    const end = performance.now();
    if (import.meta.env.DEV && end - start > 100) {
      console.warn(`Slow cart add operation: ${(end - start).toFixed(2)}ms`);
    }
  }, []);

  const handleRemoveFromCart = useCallback((productId: string) => {
    const start = performance.now();
    const currentQty = optimisticCart[productId]?.quantity || qtyOf(productId);
    
    if (currentQty > 0) {
      // Immediate UI update
      setOptimisticCart(prev => ({
        ...prev,
        [productId]: {
          quantity: currentQty - 1,
          timestamp: Date.now()
        }
      }));
      
      // Actual cart update (async)
      setTimeout(() => {
        decFromCart(productId);
        
        // Clean up optimistic state after delay
        setTimeout(() => {
          setOptimisticCart(prev => {
            const { [productId]: removed, ...rest } = prev;
            return rest;
          });
        }, 1000);
      }, 0);
    }
    
    // Performance monitoring
    const end = performance.now();
    if (import.meta.env.DEV && end - start > 100) {
      console.warn(`Slow cart remove operation: ${(end - start).toFixed(2)}ms`);
    }
  }, [optimisticCart]);

  const getOptimisticQuantity = useCallback((productId: string) => {
    return optimisticCart[productId]?.quantity ?? qtyOf(productId);
  }, [optimisticCart]);

  const clearOptimisticState = useCallback(() => {
    setOptimisticCart({});
  }, []);

  return {
    optimisticCart,
    handleAddToCart,
    handleRemoveFromCart,
    getOptimisticQuantity,
    clearOptimisticState
  };
}
