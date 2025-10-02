/**
 * Optimized Product Card Component
 * 
 * High-performance product card optimized for:
 * - Virtual scrolling compatibility
 * - Optimistic UI updates
 * - Sub-100ms interactions
 * - Memory efficiency
 * - Touch-friendly mobile interface
 */

import { memo } from "preact/compat";
import { useRef, useCallback } from "preact/hooks";
import type { Product } from "@/domain/entities/Product";

interface ProductCardOptimizedProps {
  product: Product;
  qty: number;
  onAdd: () => void;
  onRemove: () => void;
  style?: any;
  className?: string;
}

// Currency formatter (cached outside component)
const fmtINR = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
});

// Memoized product card for performance
const ProductCardOptimized = memo(({ 
  product, 
  qty, 
  onAdd, 
  onRemove, 
  style = {},
  className = ""
}: ProductCardOptimizedProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  
  // Get product icon based on category (memoized)
  const getProductIcon = useCallback((productName: string): string => {
    const name = productName.toLowerCase();
    if (name.includes("bread") || name.includes("bun")) return "🍞";
    if (name.includes("cake")) return "🎂";
    if (name.includes("donut") || name.includes("doughnut")) return "🍩";
    if (name.includes("pastry") || name.includes("croissant")) return "🥐";
    if (name.includes("sandwich") || name.includes("burger")) return "🥪";
    if (name.includes("coffee")) return "☕";
    if (name.includes("tea")) return "🍵";
    if (name.includes("juice")) return "🧃";
    if (name.includes("pizza")) return "🍕";
    if (name.includes("pasta")) return "🍝";
    return "🍽️"; // Default food icon
  }, []);
  
  // Get category tag
  const getCategoryTag = useCallback((productName: string): string => {
    const name = productName.toLowerCase();
    if (name.includes("bread")) return "Fresh baked daily";
    if (name.includes("cake")) return "Celebration special";
    if (name.includes("donut")) return "Glazed perfection";
    if (name.includes("pastry")) return "Buttery & flaky";
    if (name.includes("sandwich")) return "Made to order";
    if (name.includes("coffee")) return "Premium blend";
    return "Fresh & delicious";
  }, []);
  
  // Optimized click handlers with immediate feedback
  const handleAddClick = useCallback((e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Visual feedback
    const button = e.target as HTMLButtonElement;
    button.style.transform = "scale(0.95)";
    setTimeout(() => {
      if (button) button.style.transform = "scale(1)";
    }, 100);
    
    onAdd();
  }, [onAdd]);
  
  const handleRemoveClick = useCallback((e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Visual feedback
    const button = e.target as HTMLButtonElement;
    button.style.transform = "scale(0.95)";
    setTimeout(() => {
      if (button) button.style.transform = "scale(1)";
    }, 100);
    
    onRemove();
  }, [onRemove]);
  
  // Card hover effects
  const handleMouseEnter = useCallback(() => {
    if (cardRef.current) {
      cardRef.current.style.transform = "translateY(-4px) scale(1.02)";
      cardRef.current.style.boxShadow = "0 12px 40px rgba(14, 165, 233, 0.15)";
    }
  }, []);
  
  const handleMouseLeave = useCallback(() => {
    if (cardRef.current) {
      cardRef.current.style.transform = "translateY(0) scale(1)";
      cardRef.current.style.boxShadow = "0 4px 20px rgba(0, 0, 0, 0.08)";
    }
  }, []);
  
  const icon = getProductIcon(product.name);
  const tag = getCategoryTag(product.name);
  const formattedPrice = fmtINR.format(product.price);
  
  return (
    <div
      ref={cardRef}
      className={`product-card-optimized ${className}`}
      style={{
        background: "white",
        borderRadius: "16px",
        padding: "20px",
        boxShadow: "0 4px 20px rgba(0, 0, 0, 0.08)",
        transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
        cursor: "pointer",
        position: "relative",
        overflow: "hidden",
        height: "260px",
        display: "flex",
        flexDirection: "column",
        ...style
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Background gradient */}
      <div style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: "60px",
        background: "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)",
        opacity: 0.5,
        zIndex: 0
      }} />
      
      {/* Product Image/Icon */}
      <div style={{
        position: "relative",
        zIndex: 1,
        textAlign: "center",
        marginBottom: "16px"
      }}>
        <div style={{
          fontSize: "48px",
          marginBottom: "8px",
          filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.1))"
        }}>
          {icon}
        </div>
      </div>
      
      {/* Product Content */}
      <div style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        position: "relative",
        zIndex: 1
      }}>
        {/* Product Name */}
        <h3 style={{
          margin: "0 0 8px 0",
          fontSize: "18px",
          fontWeight: "700",
          color: "#1f2937",
          lineHeight: "1.3",
          overflow: "hidden",
          textOverflow: "ellipsis",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical"
        }}>
          {product.name}
        </h3>
        
        {/* Product Tag */}
        <p style={{
          margin: "0 0 16px 0",
          fontSize: "14px",
          color: "#6b7280",
          lineHeight: "1.4",
          flex: 1
        }}>
          {tag}
        </p>
        
        {/* Price and Actions */}
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginTop: "auto"
        }}>
          {/* Price */}
          <div style={{
            fontSize: "20px",
            fontWeight: "800",
            color: "#0ea5e9",
            textShadow: "0 1px 2px rgba(0,0,0,0.1)"
          }}>
            {formattedPrice}
          </div>
          
          {/* Add/Quantity Controls */}
          {qty <= 0 ? (
            <button
              onClick={handleAddClick}
              style={{
                background: "linear-gradient(135deg, #10b981, #059669)",
                color: "white",
                border: "none",
                borderRadius: "12px",
                width: "44px",
                height: "44px",
                fontSize: "24px",
                fontWeight: "700",
                cursor: "pointer",
                transition: "all 0.2s ease",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 4px 12px rgba(16, 185, 129, 0.3)",
                position: "relative",
                overflow: "hidden"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "scale(1.1)";
                e.currentTarget.style.boxShadow = "0 6px 16px rgba(16, 185, 129, 0.4)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "scale(1)";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(16, 185, 129, 0.3)";
              }}
              aria-label={`Add ${product.name} to cart`}
            >
              +
            </button>
          ) : (
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              background: "linear-gradient(135deg, #f8fafc, #f1f5f9)",
              borderRadius: "12px",
              padding: "4px",
              border: "2px solid #e2e8f0"
            }}>
              <button
                onClick={handleRemoveClick}
                style={{
                  background: "linear-gradient(135deg, #ef4444, #dc2626)",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  width: "36px",
                  height: "36px",
                  fontSize: "20px",
                  fontWeight: "700",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "scale(1.1)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "scale(1)";
                }}
                aria-label="Decrease quantity"
              >
                −
              </button>
              
              <span style={{
                fontSize: "18px",
                fontWeight: "700",
                color: "#1f2937",
                minWidth: "24px",
                textAlign: "center",
                padding: "0 8px"
              }}>
                {qty}
              </span>
              
              <button
                onClick={handleAddClick}
                style={{
                  background: "linear-gradient(135deg, #10b981, #059669)",
                  color: "white",
                  border: "none",
                  borderRadius: "8px",
                  width: "36px",
                  height: "36px",
                  fontSize: "20px",
                  fontWeight: "700",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "scale(1.1)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "scale(1)";
                }}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>
      
      {/* Quantity Badge (if qty > 0) */}
      {qty > 0 && (
        <div style={{
          position: "absolute",
          top: "12px",
          right: "12px",
          background: "linear-gradient(135deg, #0ea5e9, #0284c7)",
          color: "white",
          borderRadius: "50%",
          width: "28px",
          height: "28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "14px",
          fontWeight: "700",
          boxShadow: "0 2px 8px rgba(14, 165, 233, 0.3)",
          zIndex: 2
        }}>
          {qty}
        </div>
      )}
    </div>
  );
});

// Set display name for debugging (TypeScript workaround)
(ProductCardOptimized as any).displayName = "ProductCardOptimized";

export default ProductCardOptimized;
