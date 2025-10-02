import { useEffect, useMemo, useState } from "preact/hooks";
import { route } from "preact-router";
import {
  cart, cartItems,
  addToCart, decFromCart,
  clearCart
} from "@/app/state/cart.signal";
import { db } from "@/infra/storage/db";
import type { Order } from "@/domain/entities/Order";
import { DexieOrderRepo } from "@/infra/storage/DexieOrderRepo";
import { DexieOutboxRepo } from "@/infra/storage/DexieOutboxRepo";
import { PlaceOrder } from "@/application/usecases/PlaceOrder";
import { notify } from "@/app/components/Toast";

const Clock = { now: () => Date.now() };
const fmtINR = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2 });

const iconFor = (id: string) => {
  const icons = ["🍕", "🍔", "🍟", "🥤", "🍰", "☕", "🥗", "🍜", "🌮", "🍣"];
  return icons[parseInt(id.slice(-1)) % icons.length] || "🍽️";
};

export default function CartPage() {
  const [map, setMap] = useState<Map<string, any>>(new Map());
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  const subtotal = useMemo(() => {
    let t = 0;
    for (const [id, qty] of Object.entries(cart.value)) {
      const p = map.get(id);
      if (p) t += (p.price || 0) * qty;
    }
    return +t.toFixed(2);
  }, [map, cart.value]);

  const TAX = 0.10;
  const tax = +(subtotal * TAX).toFixed(2);
  const total = +(subtotal + tax).toFixed(2);

  useEffect(() => {
    (async () => {
      if (!cartItems.value.length) { setMap(new Map()); return; }
      const ids = cartItems.value.map(([id]) => id);
      const prods = await db.products.bulkGet(ids);
      const m = new Map<string, any>();
      prods.forEach((p) => { if (p) m.set(p.id, p); });
      setMap(m);
    })();
  }, [cart.value]);

  const place = async () => {
    if (!cartItems.value.length || isPlacingOrder) return;
    
    setIsPlacingOrder(true);
    try {
      const items = cartItems.value.map(([id, qty]) => {
        const p = map.get(id);
        return { productId: id, qty, price: p?.price ?? 0 };
      });
      
      const order: Order = {
        id: (globalThis.crypto?.randomUUID?.() ?? String(Clock.now())),
        items,
        total,
        status: "pending",
        updatedAt: Clock.now()
      };

      const uc = new PlaceOrder(DexieOrderRepo, DexieOutboxRepo, Clock);
      await uc.exec(order);
      
      // Clear cart after successful order placement
      clearCart();
      
      // Show success notification with order ID
      const orderShortId = order.id.slice(0, 8);
      const message = navigator.onLine 
        ? `Order #${orderShortId} placed successfully!` 
        : `Order #${orderShortId} queued offline - will sync when online`;
      notify(message, "success");
      
      // Navigate to orders page to show the new order
      setTimeout(() => {
        route("/orders");
      }, 1500); // Small delay to let user see the success message
      
    } catch (error) {
      console.error("Failed to place order:", error);
      notify("Failed to place order. Please try again.", "error");
    } finally {
      setIsPlacingOrder(false);
    }
  };

  return (
    <div className="cart-page">
      <style>{`
        .cart-page {
          min-height: 100vh;
          background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
          padding: 0;
        }

        .cart-container {
          width: 100%;
          padding: 1rem 2rem;
          display: grid;
          grid-template-columns: 1fr 400px;
          gap: 2.5rem;
          align-items: start;
          max-width: 1600px;
          margin: 0 auto;
          min-height: calc(100vh - 2rem);
        }

        /* Desktop optimizations */
        @media (min-width: 1200px) {
          .cart-container {
            padding: 2rem 3rem;
            gap: 3rem;
            grid-template-columns: 1fr 420px;
          }
        }

        /* Large desktop */
        @media (min-width: 1400px) {
          .cart-container {
            padding: 2.5rem 4rem;
            grid-template-columns: 1fr 450px;
            gap: 4rem;
          }
        }

        /* Ultra-wide screens */
        @media (min-width: 1600px) {
          .cart-container {
            max-width: 1800px;
            padding: 3rem 5rem;
            grid-template-columns: 1fr 480px;
            gap: 5rem;
          }
        }

        .cart-main {
          background: white;
          border-radius: 20px;
          box-shadow: 0 8px 32px rgba(14, 165, 233, 0.1), 0 1px 3px rgba(0, 0, 0, 0.1);
          overflow: hidden;
          border: 1px solid rgba(14, 165, 233, 0.1);
        }

        .cart-header {
          padding: 2rem 2rem 1.5rem 2rem;
          background: linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%);
          border-bottom: 1px solid rgba(255, 255, 255, 0.2);
          display: flex;
          align-items: center;
          justify-content: space-between;
          position: relative;
          overflow: hidden;
        }

        .cart-header::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: radial-gradient(circle at 20% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 50%),
                      radial-gradient(circle at 80% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 50%);
          pointer-events: none;
        }

        @media (min-width: 1200px) {
          .cart-header {
            padding: 2.5rem 3rem 2rem 3rem;
          }
        }

        .cart-title-section {
          display: flex;
          align-items: center;
          gap: 1rem;
        }

        .cart-icon {
          width: 3rem;
          height: 3rem;
          background: rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.3);
          border-radius: 16px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.5rem;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .cart-title-text {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
        }

        .cart-title {
          font-size: 1.5rem;
          font-weight: 700;
          color: white;
          margin: 0;
          line-height: 1.2;
        }

        .cart-subtitle {
          font-size: 0.875rem;
          color: rgba(255, 255, 255, 0.8);
          margin: 0;
          font-weight: 500;
        }

        .cart-badge {
          background: rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(10px);
          color: white;
          padding: 0.375rem 0.75rem;
          border-radius: 20px;
          font-size: 0.75rem;
          font-weight: 600;
          border: 1px solid rgba(255, 255, 255, 0.3);
        }

        .clear-btn {
          background: rgba(255, 255, 255, 0.2);
          backdrop-filter: blur(10px);
          color: white;
          border: 1px solid rgba(255, 255, 255, 0.3);
          padding: 0.75rem 1.5rem;
          border-radius: 12px;
          font-size: 0.875rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .clear-btn:hover {
          background: rgba(255, 255, 255, 0.3);
          transform: translateY(-1px);
        }

        .cart-items {
          padding: 0;
          max-height: 450px;
          overflow-y: auto;
        }

        @media (min-width: 1200px) {
          .cart-items {
            max-height: 500px;
          }
        }

        @media (min-width: 1400px) {
          .cart-items {
            max-height: 600px;
          }
        }

        .cart-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          padding: 1.25rem 1.5rem;
          border-bottom: 1px solid #f1f5f9;
          transition: all 0.2s ease;
        }

        @media (min-width: 1200px) {
          .cart-item {
            padding: 1.5rem 2rem;
            gap: 1.5rem;
          }
        }

        .cart-item:last-child {
          border-bottom: none;
        }

        .cart-item:hover {
          background: #f8fafc;
          transform: translateX(2px);
        }

        .item-icon {
          width: 3rem;
          height: 3rem;
          background: #f3f4f6;
          border-radius: 0.5rem;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.5rem;
          flex-shrink: 0;
        }

        .item-left {
          display: flex;
          align-items: center;
          gap: 1rem;
          flex: 1;
          min-width: 0;
        }

        .item-details {
          flex: 1;
          min-width: 0;
        }

        .item-name {
          font-size: 1rem;
          font-weight: 600;
          color: #1f2937;
          margin: 0 0 0.25rem 0;
          line-height: 1.4;
        }

        .item-meta {
          font-size: 0.875rem;
          color: #6b7280;
          margin: 0;
          line-height: 1.3;
        }

        .item-right {
          display: flex;
          align-items: center;
          gap: 1rem;
          flex-shrink: 0;
        }

        .item-price {
          font-size: 1.125rem;
          font-weight: 700;
          color: #1f2937;
          min-width: 5rem;
          text-align: right;
        }

        .quantity-controls {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          background: #f0f9ff;
          border: 1px solid #e0f2fe;
          border-radius: 12px;
          padding: 0.25rem;
          box-shadow: 0 1px 2px rgba(14, 165, 233, 0.1);
        }

        @media (min-width: 1200px) {
          .quantity-controls {
            gap: 0.75rem;
            padding: 0.375rem;
            border-radius: 14px;
          }
        }

        .qty-btn {
          width: 2rem;
          height: 2rem;
          background: linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%);
          color: white;
          border: none;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          font-size: 0.875rem;
          font-weight: 600;
          transition: all 0.2s ease;
          box-shadow: 0 2px 4px rgba(14, 165, 233, 0.2);
        }

        @media (min-width: 1200px) {
          .qty-btn {
            width: 2.25rem;
            height: 2.25rem;
            font-size: 1rem;
            border-radius: 10px;
          }
        }

        .qty-btn:hover {
          background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
          transform: scale(1.05);
          box-shadow: 0 4px 8px rgba(14, 165, 233, 0.3);
        }

        .qty-btn:active {
          transform: scale(0.95);
        }

        .qty-btn:focus-visible {
          outline: 2px solid #0ea5e9;
          outline-offset: 2px;
        }

        .clear-btn:focus-visible,
        .checkout-btn:focus-visible {
          outline: 2px solid #0ea5e9;
          outline-offset: 2px;
        }

        /* Loading state */
        .checkout-btn:disabled {
          opacity: 0.7;
          cursor: not-allowed;
          transform: none;
        }

        .checkout-btn:disabled:hover {
          transform: none;
          background: linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%);
        }

        .qty-display {
          min-width: 2rem;
          text-align: center;
          font-weight: 600;
          color: #1f2937;
          font-size: 0.875rem;
        }

        .cart-sidebar {
          background: white;
          border-radius: 20px;
          box-shadow: 0 8px 32px rgba(14, 165, 233, 0.1), 0 1px 3px rgba(0, 0, 0, 0.1);
          padding: 2rem;
          height: fit-content;
          position: sticky;
          top: 1rem;
          border: 1px solid rgba(14, 165, 233, 0.1);
        }

        .sidebar-title {
          font-size: 1.25rem;
          font-weight: 700;
          color: #0f172a;
          margin: 0 0 1.5rem 0;
          padding-bottom: 0.75rem;
          border-bottom: 2px solid #e0f2fe;
        }

        .bill-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 0.75rem;
          font-size: 0.875rem;
        }

        .bill-label {
          color: #6b7280;
        }

        .bill-value {
          color: #1f2937;
          font-weight: 500;
        }

        .bill-total {
          display: flex;
          justify-content: space-between;
          padding-top: 0.75rem;
          border-top: 1px solid #f1f5f9;
          font-size: 1.125rem;
          font-weight: 700;
          color: #1f2937;
        }

        .checkout-btn {
          width: 100%;
          background: linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%);
          color: white;
          border: none;
          padding: 1rem 1.5rem;
          border-radius: 16px;
          font-size: 1rem;
          font-weight: 700;
          cursor: pointer;
          margin-top: 2rem;
          transition: all 0.3s ease;
          box-shadow: 0 4px 16px rgba(14, 165, 233, 0.3);
          position: relative;
          overflow: hidden;
        }

        .checkout-btn::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
          transition: left 0.5s ease;
        }

        .checkout-btn:hover::before {
          left: 100%;
        }

        .checkout-btn:hover {
          background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(14, 165, 233, 0.4);
        }

        .cart-sidebar {
          background: white;
          border-radius: 20px;
          padding: 2rem;
          box-shadow: 0 8px 32px rgba(14, 165, 233, 0.1), 0 1px 3px rgba(0, 0, 0, 0.1);
          border: 1px solid rgba(14, 165, 233, 0.1);
          position: sticky;
          top: 2rem;
          height: fit-content;
        }

        @media (min-width: 1200px) {
          .cart-sidebar {
            padding: 2.5rem;
            border-radius: 24px;
          }
        }

        @media (min-width: 1400px) {
          .cart-sidebar {
            padding: 3rem;
          }
        }

        .empty-cart {
          text-align: center;
          padding: 4rem 2rem;
          color: #6b7280;
        }

        @media (min-width: 1200px) {
          .empty-cart {
            padding: 5rem 3rem;
          }
        }

        @media (min-width: 1400px) {
          .empty-cart {
            padding: 6rem 4rem;
          }
        }

        .empty-icon {
          font-size: 4rem;
          margin-bottom: 1rem;
        }

        @media (min-width: 1200px) {
          .empty-icon {
            font-size: 5rem;
            margin-bottom: 1.5rem;
          }
        }

        .empty-title {
          font-size: 1.25rem;
          font-weight: 600;
          color: #1f2937;
          margin: 0 0 0.5rem 0;
        }

        .empty-text {
          font-size: 0.875rem;
          margin: 0;
        }

        /* Tablet Styles */
        @media (max-width: 1024px) {
          .cart-container {
            grid-template-columns: 1fr;
            gap: 1.5rem;
            padding: 1rem;
            max-width: 100%;
          }
          
          .cart-sidebar {
            position: static;
          }
        }

        /* Mobile Styles */
        @media (max-width: 768px) {
          .cart-page {
            padding: 0;
          }

          .cart-container {
            gap: 1.25rem;
            padding: 0.75rem;
            max-width: 100%;
          }

          .cart-header {
            padding: 1.5rem 1rem;
            flex-direction: column;
            gap: 1rem;
            align-items: center;
            text-align: center;
          }

          .cart-title-section {
            flex-direction: column;
            align-items: center;
            gap: 0.75rem;
          }

          .cart-icon {
            width: 2.5rem;
            height: 2.5rem;
            font-size: 1.25rem;
          }

          .cart-title {
            font-size: 1.25rem;
          }

          .cart-subtitle {
            font-size: 0.8rem;
          }

          .clear-btn {
            width: 100%;
            max-width: 200px;
          }

          .cart-item {
            padding: 1.25rem 1rem;
            flex-direction: row;
            align-items: center;
            gap: 1rem;
          }

          .item-left {
            gap: 0.75rem;
          }

          .item-icon {
            width: 2.5rem;
            height: 2.5rem;
            font-size: 1.25rem;
          }

          .item-name {
            font-size: 1rem;
            font-weight: 600;
          }

          .item-meta {
            font-size: 0.875rem;
            color: #6b7280;
          }

          .item-price {
            font-size: 1.125rem;
            font-weight: 700;
            min-width: 4.5rem;
          }

          .quantity-controls {
            padding: 0.375rem;
          }

          .qty-btn {
            width: 2.25rem;
            height: 2.25rem;
            font-size: 1rem;
          }

          .qty-display {
            min-width: 2.25rem;
            font-size: 1rem;
          }

          .cart-sidebar {
            padding: 1.5rem;
          }

          .sidebar-title {
            font-size: 1.125rem;
          }

          .empty-cart {
            padding: 2rem 1rem;
          }
        }

        /* Small Mobile */
        @media (max-width: 480px) {
          .cart-container {
            padding: 0.5rem;
            gap: 1rem;
            max-width: 100%;
          }

          .item-icon {
            width: 2.5rem;
            height: 2.5rem;
            font-size: 1.25rem;
          }

          .qty-btn {
            width: 1.75rem;
            height: 1.75rem;
            font-size: 0.75rem;
          }

          .qty-display {
            min-width: 1.5rem;
            font-size: 0.875rem;
          }
        }

        /* Extra Small Mobile */
        @media (max-width: 360px) {
          .cart-container {
            padding: 0.25rem;
            gap: 0.75rem;
            max-width: 100%;
          }

          .cart-main, .cart-sidebar {
            border-radius: 12px;
          }
        }
      `}</style>

      <div className="cart-container">
        <div className="cart-main">
          <div className="cart-header">
            <div className="cart-title-section">
              <div className="cart-icon">🛒</div>
              <div className="cart-title-text">
                <h1 className="cart-title">Your Order</h1>
                <p className="cart-subtitle">Review and manage your items</p>
              </div>
              <span className="cart-badge">{cartItems.value.length} items</span>
            </div>
            {cartItems.value.length > 0 && (
              <button className="clear-btn" onClick={clearCart}>
                Clear All
              </button>
            )}
          </div>

          <div className="cart-items">
            {cartItems.value.length === 0 ? (
              <div className="empty-cart">
                <div className="empty-icon">🍽️</div>
                <h2 className="empty-title">Your cart is empty</h2>
                <p className="empty-text">Add some delicious items to get started!</p>
              </div>
            ) : (
              cartItems.value.map(([id, qty]) => {
                const p = map.get(id);
                const unit = p?.price ?? 0;
                return (
                  <div key={id} className="cart-item">
                    <div className="item-left">
                      <div className="item-icon">
                        {iconFor(id)}
                      </div>
                      <div className="item-details">
                        <h3 className="item-name">{p?.name ?? "—"}</h3>
                        <p className="item-meta">{qty} × {fmtINR.format(unit)}</p>
                      </div>
                    </div>
                    <div className="item-right">
                      <div className="item-price">{fmtINR.format(unit * qty)}</div>
                      <div className="quantity-controls">
                        <button className="qty-btn" onClick={() => decFromCart(id)}>−</button>
                        <span className="qty-display">{qty}</span>
                        <button className="qty-btn" onClick={() => addToCart(id)}>+</button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {cartItems.value.length > 0 && (
          <div className="cart-sidebar">
            <h2 className="sidebar-title">Order Summary</h2>
            
            <div className="bill-row">
              <span className="bill-label">Subtotal ({cartItems.value.length} items)</span>
              <span className="bill-value">{fmtINR.format(subtotal)}</span>
              </div>

            <div className="bill-row">
              <span className="bill-label">Tax (10%)</span>
              <span className="bill-value">{fmtINR.format(tax)}</span>
      </div>

            <div className="bill-total">
              <span>Total</span>
              <span>{fmtINR.format(total)}</span>
            </div>

            <button 
              className="checkout-btn" 
              onClick={place}
              disabled={isPlacingOrder}
            >
              {isPlacingOrder ? "Placing Order..." : "Place Order →"}
            </button>
        </div>
      )}
        </div>
    </div>
  );
}
