// src/app/components/ProductCard.tsx
import { useRef } from "preact/hooks";

type Props = {
  p: { id: string; name: string };
  icon?: string;                        // emoji icon (optional)
  tag?: string;                         // small label below title (optional)
  price: string;                        // INR formatted
  qty: number;
  onInc: () => void;
  onDec: () => void;
};

export default function ProductCard({ p, icon = "🍣", tag, price, qty, onInc, onDec }: Props) {
  const cardRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={cardRef}
      className="product-card"
    >
      {/* image / thumb area */}
      <div className="product-image">
        <div className="product-icon">{icon}</div>
      </div>

      {/* content area */}
      <div className="product-content">
        <div className="product-title">
          {p.name}
        </div>
        <div className="product-tag">
          {tag ? tag : "Combination set · fresh & tasty"}
        </div>

        {/* bottom row: price + action */}
        <div className="product-footer">
          <div className="product-price">{price}</div>

          {qty <= 0 ? (
            <button
              onClick={onInc}
              aria-label={`Add ${p.name}`}
              className="add-button"
            >
              +
            </button>
          ) : (
            <div className="quantity-controls">
              <button onClick={onDec} className="quantity-button" aria-label="Decrease">−</button>
              <div className="quantity-display">{qty}</div>
              <button onClick={onInc} className="quantity-button" aria-label="Increase">+</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============== styles ============== */
// All styles moved to responsive.css for better organization
