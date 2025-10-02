/**
 * Enhanced Catalog Page with Pagination and Efficient Search
 * 
 * Optimized for handling large datasets with:
 * - Server-side pagination for better performance
 * - Debounced search with indexed search tokens
 * - Category filtering with real-time counts
 * - Infinite scroll and traditional pagination modes
 * - Optimistic UI updates for sub-100ms cart operations
 * - Performance monitoring and metrics
 * - Responsive design for all devices
 */

import { useEffect, useRef, useState, useCallback } from "preact/hooks";
import { seedProductsIfEmpty } from "@/infra/storage/db";
import { DexieProductRepo } from "@/infra/storage/DexieProductRepo";
import ProductCardOptimized from "@/app/components/ProductCardOptimized";
import { addToCart, decFromCart, qtyOf } from "@/app/state/cart.signal";
import { notify } from "@/app/components/Toast";
import type { ProductSearchOptions, ProductSearchResult } from "@/application/ports/ProductRepo";

// Performance constants
const SEARCH_DEBOUNCE_MS = 300;
const DEFAULT_PAGE_SIZE = 24;
const INFINITE_SCROLL_THRESHOLD = 200;

// Categories
const ALL_CATS = ["All Menu", "Breads", "Cakes", "Donuts", "Pastries", "Sandwich"] as const;
type Cat = typeof ALL_CATS[number];

// Pagination mode
type PaginationMode = 'infinite' | 'traditional';

// Optimistic cart state
interface OptimisticCartState {
  [productId: string]: {
    quantity: number;
    timestamp: number;
  };
}

// Debounced search hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  
  return debouncedValue;
}

export default function CatalogPage() {
  // Core state
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [category, setCategory] = useState<Cat>("All Menu");
  const [paginationMode, setPaginationMode] = useState<PaginationMode>('infinite');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [searchResult, setSearchResult] = useState<ProductSearchResult>({
    products: [],
    total: 0,
    hasMore: false,
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE
  });
  
  // Category counts
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  
  // Performance state
  const [optimisticCart, setOptimisticCart] = useState<OptimisticCartState>({});
  
  // Refs
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  
  // Hooks
  const debouncedSearch = useDebounce(searchQuery.trim().toLowerCase(), SEARCH_DEBOUNCE_MS);
  
  // Load category counts
  const loadCategoryCounts = useCallback(async () => {
    try {
      const counts: Record<string, number> = {};
      
      for (const cat of ALL_CATS) {
        counts[cat] = await DexieProductRepo.countByCategory(cat);
      }
      
      setCategoryCounts(counts);
    } catch (error) {
      console.error("Failed to load category counts:", error);
    }
  }, []);
  
  // Search products with pagination
  const searchProducts = useCallback(async (
    query: string = debouncedSearch,
    cat: Cat = category,
    page: number = currentPage,
    append: boolean = false
  ) => {
    try {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      
      const searchOptions: ProductSearchOptions = {
        query: query || undefined,
        category: cat !== "All Menu" ? cat : undefined,
        limit: pageSize,
        offset: (page - 1) * pageSize,
        sortBy: 'name',
        sortOrder: 'asc'
      };
      
      const start = performance.now();
      const result = await DexieProductRepo.searchPaginated(searchOptions);
      const end = performance.now();
      
      console.log(`Search completed in ${(end - start).toFixed(2)}ms: ${result.products.length} products`);
      
      if (append && paginationMode === 'infinite') {
        // Append to existing products for infinite scroll
        setSearchResult(prev => ({
          ...result,
          products: [...prev.products, ...result.products]
        }));
      } else {
        // Replace products for traditional pagination or new search
        setSearchResult(result);
      }
      
    } catch (error) {
      console.error("Failed to search products:", error);
      notify("Failed to load products", "error");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [debouncedSearch, category, currentPage, pageSize, paginationMode]);
  
  // Initialize data
  useEffect(() => {
    const initializeData = async () => {
      await seedProductsIfEmpty();
      await loadCategoryCounts();
      await searchProducts();
    };
    
    initializeData();
  }, []);
  
  // Search when query, category, or page changes
  useEffect(() => {
    if (debouncedSearch !== searchQuery.trim().toLowerCase()) return; // Wait for debounce
    
    setCurrentPage(1); // Reset to first page on new search
    searchProducts(debouncedSearch, category, 1, false);
  }, [debouncedSearch, category]);
  
  // Load more for traditional pagination
  useEffect(() => {
    if (currentPage === 1) return; // Skip initial load
    
    if (paginationMode === 'traditional') {
      searchProducts(debouncedSearch, category, currentPage, false);
    } else {
      searchProducts(debouncedSearch, category, currentPage, true);
    }
  }, [currentPage]);
  
  // Infinite scroll handler
  const handleScroll = useCallback(() => {
    if (paginationMode !== 'infinite' || loadingMore || !searchResult.hasMore) return;
    
    const container = scrollContainerRef.current;
    if (!container) return;
    
    const { scrollTop, scrollHeight, clientHeight } = container;
    const scrollBottom = scrollTop + clientHeight;
    
    if (scrollHeight - scrollBottom < INFINITE_SCROLL_THRESHOLD) {
      setCurrentPage(prev => prev + 1);
    }
  }, [paginationMode, loadingMore, searchResult.hasMore]);
  
  // Attach scroll listener
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    
    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  // Optimistic cart operations
  const handleAddToCart = useCallback((productId: string) => {
    setOptimisticCart(prev => ({
      ...prev,
      [productId]: {
        quantity: (prev[productId]?.quantity || qtyOf(productId)) + 1,
        timestamp: Date.now()
      }
    }));
    
    setTimeout(() => {
      addToCart(productId);
      setTimeout(() => {
        setOptimisticCart(prev => {
          const { [productId]: removed, ...rest } = prev;
          return rest;
        });
      }, 1000);
    }, 0);
  }, []);
  
  const handleRemoveFromCart = useCallback((productId: string) => {
    const currentQty = optimisticCart[productId]?.quantity || qtyOf(productId);
    if (currentQty > 0) {
      setOptimisticCart(prev => ({
        ...prev,
        [productId]: {
          quantity: currentQty - 1,
          timestamp: Date.now()
        }
      }));
      
      setTimeout(() => {
        decFromCart(productId);
        setTimeout(() => {
          setOptimisticCart(prev => {
            const { [productId]: removed, ...rest } = prev;
            return rest;
          });
        }, 1000);
      }, 0);
    }
  }, [optimisticCart]);
  
  const getOptimisticQuantity = useCallback((productId: string) => {
    return optimisticCart[productId]?.quantity ?? qtyOf(productId);
  }, [optimisticCart]);
  
  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
  
  // Pagination controls
  const totalPages = Math.ceil(searchResult.total / pageSize);
  
  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };
  
  const renderPaginationControls = () => {
    if (paginationMode !== 'traditional' || totalPages <= 1) return null;
    
    const pages = [];
    const maxVisiblePages = 5;
    const startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }
    
    return (
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: "8px",
        marginTop: "32px",
        padding: "20px"
      }}>
        <button
          onClick={() => goToPage(currentPage - 1)}
          disabled={currentPage === 1}
          style={{
            padding: "8px 16px",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            background: currentPage === 1 ? "#f8fafc" : "white",
            color: currentPage === 1 ? "#9ca3af" : "#374151",
            cursor: currentPage === 1 ? "not-allowed" : "pointer"
          }}
        >
          Previous
        </button>
        
        {pages.map(page => (
          <button
            key={page}
            onClick={() => goToPage(page)}
            style={{
              padding: "8px 12px",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              background: page === currentPage ? "#0ea5e9" : "white",
              color: page === currentPage ? "white" : "#374151",
              cursor: "pointer",
              fontWeight: page === currentPage ? "600" : "400"
            }}
          >
            {page}
          </button>
        ))}
        
        <button
          onClick={() => goToPage(currentPage + 1)}
          disabled={currentPage === totalPages}
          style={{
            padding: "8px 16px",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            background: currentPage === totalPages ? "#f8fafc" : "white",
            color: currentPage === totalPages ? "#9ca3af" : "#374151",
            cursor: currentPage === totalPages ? "not-allowed" : "pointer"
          }}
        >
          Next
        </button>
      </div>
    );
  };

  return (
    <div style={{
      background: "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)",
      minHeight: "100vh",
      width: "100%",
      padding: 0,
      margin: 0
    }}>
      <div style={{ 
        width: "100%", 
        maxWidth: "1400px", 
        margin: "0 auto", 
        padding: "24px clamp(16px, 4vw, 40px) 12px" 
      }}>
        
        {/* Header Controls */}
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "24px",
          flexWrap: "wrap",
          gap: "16px"
        }}>
          <h1 style={{
            fontSize: "32px",
            fontWeight: "800",
            color: "#1f2937",
            margin: 0
          }}>
            Product Catalog
          </h1>
          
          {/* Pagination Mode Toggle */}
          <div style={{
            display: "flex",
            gap: "8px",
            background: "white",
            borderRadius: "12px",
            padding: "4px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.1)"
          }}>
            <button
              onClick={() => setPaginationMode('infinite')}
              style={{
                padding: "8px 16px",
                border: "none",
                borderRadius: "8px",
                background: paginationMode === 'infinite' ? "#0ea5e9" : "transparent",
                color: paginationMode === 'infinite' ? "white" : "#6b7280",
                fontSize: "14px",
                fontWeight: "600",
                cursor: "pointer"
              }}
            >
              Infinite Scroll
            </button>
            <button
              onClick={() => setPaginationMode('traditional')}
              style={{
                padding: "8px 16px",
                border: "none",
                borderRadius: "8px",
                background: paginationMode === 'traditional' ? "#0ea5e9" : "transparent",
                color: paginationMode === 'traditional' ? "white" : "#6b7280",
                fontSize: "14px",
                fontWeight: "600",
                cursor: "pointer"
              }}
            >
              Pages
            </button>
          </div>
        </div>
        
        {/* Category Chips */}
        <div style={{ 
          display: "flex", 
          gap: 8, 
          overflowX: "auto", 
          paddingBottom: 16, 
          paddingTop: 8,
          scrollbarWidth: "none",
          msOverflowStyle: "none"
        }}>
          {ALL_CATS.map(cat => {
            const active = cat === category;
            const count = categoryCounts[cat] || 0;
            return (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 16px",
                  borderRadius: "20px",
                  border: "none",
                  background: active 
                    ? "linear-gradient(135deg, #0ea5e9, #0284c7)" 
                    : "linear-gradient(135deg, #F8FAFC, #F1F5F9)",
                  color: active ? "white" : "#374151",
                  fontSize: "14px",
                  fontWeight: "600",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  boxShadow: active 
                    ? "0 4px 12px rgba(14, 165, 233, 0.3)" 
                    : "0 2px 4px rgba(0, 0, 0, 0.05)",
                  whiteSpace: "nowrap",
                  minWidth: "fit-content"
                }}
              >
                <span>{cat}</span>
                <span style={{
                  background: active ? "rgba(255,255,255,0.2)" : "#e5e7eb",
                  color: active ? "white" : "#6b7280",
                  borderRadius: "10px",
                  padding: "2px 6px",
                  fontSize: "12px",
                  fontWeight: "700"
                }}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
        
        {/* Search Bar */}
        <div style={{
          position: "relative",
          marginBottom: "24px",
          maxWidth: "600px"
        }}>
          <div style={{
            position: "absolute",
            left: "16px",
            top: "50%",
            transform: "translateY(-50%)",
            color: "#9ca3af",
            fontSize: "20px",
            pointerEvents: "none"
          }}>
            🔍
          </div>
          <input
            ref={inputRef}
            type="text"
            placeholder="Search products... (Press '/' to focus)"
            value={searchQuery}
            onInput={(e) => setSearchQuery((e.target as HTMLInputElement).value)}
            style={{
              width: "100%",
              padding: "16px 16px 16px 50px",
              fontSize: "16px",
              border: "2px solid transparent",
              borderRadius: "16px",
              background: "white",
              boxShadow: "0 4px 20px rgba(0, 0, 0, 0.08)",
              transition: "all 0.3s ease",
              outline: "none"
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = "#0ea5e9";
              e.currentTarget.style.boxShadow = "0 4px 20px rgba(14, 165, 233, 0.2)";
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = "transparent";
              e.currentTarget.style.boxShadow = "0 4px 20px rgba(0, 0, 0, 0.08)";
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              style={{
                position: "absolute",
                right: "16px",
                top: "50%",
                transform: "translateY(-50%)",
                background: "#ef4444",
                color: "white",
                border: "none",
                borderRadius: "50%",
                width: "24px",
                height: "24px",
                cursor: "pointer",
                fontSize: "14px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              ×
            </button>
          )}
        </div>
        
        {/* Results Summary */}
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "20px",
          padding: "12px 16px",
          background: "rgba(255, 255, 255, 0.7)",
          borderRadius: "12px",
          backdropFilter: "blur(10px)",
          flexWrap: "wrap",
          gap: "12px"
        }}>
          <span style={{ color: "#374151", fontWeight: "600" }}>
            {searchResult.total} products found
            {debouncedSearch && ` for "${debouncedSearch}"`}
            {paginationMode === 'traditional' && ` (Page ${currentPage} of ${totalPages})`}
          </span>
          
          <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
            {debouncedSearch && (
              <button
                onClick={() => setSearchQuery("")}
                style={{
                  background: "linear-gradient(135deg, #ef4444, #dc2626)",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  padding: "6px 12px",
                  fontSize: "12px",
                  fontWeight: "600",
                  cursor: "pointer"
                }}
              >
                Clear Search
              </button>
            )}
            
            {/* Page Size Selector */}
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number((e.target as HTMLSelectElement).value));
                setCurrentPage(1);
              }}
              style={{
                padding: "6px 12px",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                background: "white",
                fontSize: "12px"
              }}
            >
              <option value={12}>12 per page</option>
              <option value={24}>24 per page</option>
              <option value={48}>48 per page</option>
              <option value={96}>96 per page</option>
            </select>
          </div>
        </div>
        
        {/* Products Grid */}
        <div
          ref={scrollContainerRef}
          style={{
            maxHeight: paginationMode === 'infinite' ? "80vh" : "none",
            overflowY: paginationMode === 'infinite' ? "auto" : "visible",
            overflowX: "hidden"
          }}
        >
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: "20px",
            padding: "0 4px"
          }}>
            {loading && searchResult.products.length === 0 ? (
              // Loading skeleton
              Array.from({ length: pageSize }, (_, i) => (
                <div
                  key={i}
                  style={{
                    height: "260px",
                    background: "linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)",
                    backgroundSize: "200% 100%",
                    animation: "shimmer 2s infinite",
                    borderRadius: "16px"
                  }}
                />
              ))
            ) : searchResult.products.length === 0 ? (
              // Empty state
              <div style={{
                gridColumn: "1 / -1",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "60px 20px",
                background: "rgba(255, 255, 255, 0.7)",
                borderRadius: "16px",
                backdropFilter: "blur(10px)"
              }}>
                <div style={{ fontSize: "64px", marginBottom: "24px", opacity: 0.6 }}>🔍</div>
                <div style={{ fontSize: "20px", fontWeight: "700", marginBottom: "12px", color: "#374151" }}>
                  No products found
                </div>
                <div style={{ fontSize: "16px", color: "#6B7280", textAlign: "center", maxWidth: "300px" }}>
                  Try adjusting your search terms or selecting a different category
                </div>
              </div>
            ) : (
              // Products
              searchResult.products.map((product) => (
                <ProductCardOptimized
                  key={product.id}
                  product={product}
                  qty={getOptimisticQuantity(product.id)}
                  onAdd={() => handleAddToCart(product.id)}
                  onRemove={() => handleRemoveFromCart(product.id)}
                  style={{
                    opacity: optimisticCart[product.id] ? 0.8 : 1,
                    transition: "opacity 0.2s ease"
                  }}
                />
              ))
            )}
          </div>
          
          {/* Loading more indicator for infinite scroll */}
          {loadingMore && paginationMode === 'infinite' && (
            <div style={{
              display: "flex",
              justifyContent: "center",
              padding: "20px",
              color: "#6b7280"
            }}>
              Loading more products...
            </div>
          )}
        </div>
        
        {/* Traditional Pagination Controls */}
        {renderPaginationControls()}
      </div>
      
      {/* Shimmer animation */}
      <style>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
      `}</style>
    </div>
  );
}

