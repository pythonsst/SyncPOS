import { route } from "preact-router";
import { timeUtils } from "@/shared/utils/timeUtils";

type OrderRow = {
  id: string;
  total: number;
  status: "pending" | "preparing" | "completed" | string;
  updatedAt?: number;
};

const fmtINR = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
});

const colors = {
  primary: "#0ea5e9",
  success: "#10b981",
  warning: "#f59e0b",
  gray: {
    100: "#f3f4f6",
    200: "#e5e7eb",
    300: "#d1d5db",
    400: "#9ca3af",
    500: "#6b7280",
    600: "#4b5563",
    700: "#374151",
    800: "#1f2937"
  }
};

interface OrderCardProps {
  order: OrderRow;
  onPrepare: () => void;
  onComplete: () => void;
  onPrintReceipt?: (orderId: string) => void; // Optional since not used
  onPrintKitchen?: (orderId: string) => void; // Optional since not used
  isPrinting?: boolean; // Optional since not used
}

export default function OrderCard({
  order,
  onPrepare,
  onComplete
}: OrderCardProps) {
  const isPending = order.status === "pending";
  const isPreparing = order.status === "preparing";
  const isCompleted = order.status === "completed";

  // Calculate urgency based on time
  const orderAge = order.updatedAt ? Date.now() - order.updatedAt : 0;
  const isUrgent = orderAge > 15 * 60 * 1000; // 15 minutes
  const isVeryUrgent = orderAge > 30 * 60 * 1000; // 30 minutes

  const getBorderColor = () => {
    if (isCompleted) return colors.success;
    if (isVeryUrgent) return "#EF4444";
    if (isUrgent) return "#F59E0B";
    if (isPreparing) return colors.primary;
    return colors.warning;
  };

  const getStatusInfo = () => {
    if (isPending) return { text: "Awaiting Kitchen", icon: "⏳", bg: "#FEF3C7", color: "#B45309" };
    if (isPreparing) return { text: "Being Prepared", icon: "👨‍🍳", bg: "#E0E7FF", color: "#3730A3" };
    if (isCompleted) return { text: "Ready for Pickup", icon: "✅", bg: "#D1FAE5", color: "#047857" };
    return { text: order.status, icon: "📋", bg: colors.gray[100], color: colors.gray[600] };
  };

  const statusInfo = getStatusInfo();

  return (
    <div className="order-card-simple" style={{
      background: "white",
      borderRadius: "16px",
      padding: "20px",
      marginBottom: "16px",
      border: `2px solid ${getBorderColor()}`,
      boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
      transition: "all 0.3s ease",
      cursor: "pointer",
      position: "relative"
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.transform = "translateY(-4px)";
      e.currentTarget.style.boxShadow = "0 8px 32px rgba(14, 165, 233, 0.15)";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = "translateY(0)";
      e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,0,0,0.08)";
    }}
    onClick={(e) => {
      // Don't navigate if clicking on buttons
      if ((e.target as HTMLElement).tagName === 'BUTTON') return;
      route(`/orders/${order.id}`);
    }}>
      
      {/* Urgency indicator - Mobile Friendly */}
      {(isVeryUrgent || isUrgent) && (
        <div className="urgency-badge" style={{
          position: "absolute",
          top: "8px",
          right: "8px",
          background: isVeryUrgent ? "#EF4444" : "#F59E0B",
          color: "white",
          padding: "4px 8px",
          borderRadius: "12px",
          fontSize: "10px",
          fontWeight: "700",
          textTransform: "uppercase",
          zIndex: 10,
          boxShadow: "0 2px 8px rgba(0,0,0,0.2)"
        }}>
          {isVeryUrgent ? "🚨 URGENT" : "⚡ PRIORITY"}
        </div>
      )}

      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "16px"
      }}>
        
        {/* Left: Order Info */}
        <div className="order-info" style={{ 
          display: "flex", 
          alignItems: "center", 
          gap: "16px", 
          flex: 1 
        }}>
          {/* Order Icon */}
          <div style={{
            width: "48px",
            height: "48px",
            background: statusInfo.bg,
            borderRadius: "12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "20px",
            border: `2px solid ${getBorderColor()}20`
          }}>
            {statusInfo.icon}
          </div>

          {/* Order Details */}
          <div className="order-details" style={{ flex: 1 }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              marginBottom: "8px",
              flexWrap: "wrap"
            }}>
              <div style={{
                fontSize: "16px",
                fontWeight: "700",
                color: colors.gray[800],
                fontFamily: "monospace"
              }}>
                #{order.id.slice(0, 8)}
              </div>
              
              <div style={{
                background: statusInfo.bg,
                color: statusInfo.color,
                padding: "4px 8px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: "600",
                textTransform: "uppercase"
              }}>
                {statusInfo.text}
              </div>
            </div>

            <div className="order-meta" style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              flexWrap: "wrap"
            }}>
              <div style={{
                fontSize: "20px",
                fontWeight: "800",
                color: colors.gray[800]
              }}>
                {fmtINR.format(order.total)}
              </div>
              
              <div style={{
                fontSize: "12px",
                color: colors.gray[500],
                fontWeight: "500"
              }}>
                {order.updatedAt ? timeUtils.formatRelativeTime(order.updatedAt) : 'Just now'}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="order-actions" style={{
          display: "flex",
          flexDirection: "column",
          gap: "8px",
          alignItems: "flex-end"
        }}>
          {/* Status Action */}
          {isPending && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onPrepare();
              }}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                border: "none",
                background: colors.primary,
                color: "white",
                fontSize: "14px",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.2s ease"
              }}
            >
              👨‍🍳 Start Cooking
            </button>
          )}

          {isPreparing && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onComplete();
              }}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                border: "none",
                background: colors.success,
                color: "white",
                fontSize: "14px",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.2s ease"
              }}
            >
              ✅ Order Ready
            </button>
          )}

          {/* View Details Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              route(`/orders/${order.id}`);
            }}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              border: "none",
              background: "linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)",
              color: colors.gray[700],
              fontSize: "12px",
              fontWeight: "600",
              cursor: "pointer",
              transition: "all 0.2s ease",
              display: "flex",
              alignItems: "center",
              gap: "6px"
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)";
              e.currentTarget.style.color = "white";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)";
              e.currentTarget.style.color = colors.gray[700];
            }}
          >
            👁️ View Details
          </button>
        </div>
      </div>

      {/* Click indicator */}
      <div style={{
        position: "absolute",
        bottom: "8px",
        right: "12px",
        fontSize: "10px",
        color: colors.gray[400],
        fontWeight: "500",
        opacity: 0.6
      }}>
        👁️ Click for details
      </div>

      {/* Mobile Responsive Styles */}
      <style>{`
        @media (max-width: 768px) {
          .order-card-simple {
            padding: 16px !important;
            margin-bottom: 12px !important;
            padding-top: 40px !important; /* Extra space for urgency badge */
          }
          
          .urgency-badge {
            top: 4px !important;
            right: 4px !important;
            font-size: 9px !important;
            padding: 3px 6px !important;
          }
          
          .order-info {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 12px !important;
          }
          
          .order-details {
            width: 100% !important;
          }
          
          .order-meta {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 8px !important;
          }
          
          .order-actions {
            width: 100% !important;
            flex-direction: row !important;
            justify-content: space-between !important;
            align-items: center !important;
            margin-top: 12px !important;
          }
          
          .order-actions button {
            padding: 10px 16px !important;
            font-size: 14px !important;
          }
        }
        
        @media (max-width: 480px) {
          .order-card-simple {
            padding: 12px !important;
            padding-top: 36px !important; /* Extra space for urgency badge */
          }
          
          .urgency-badge {
            top: 2px !important;
            right: 2px !important;
            font-size: 8px !important;
            padding: 2px 4px !important;
          }
          
          .order-actions {
            flex-direction: column !important;
            gap: 8px !important;
            align-items: stretch !important;
          }
          
          .order-actions button {
            width: 100% !important;
            text-align: center !important;
          }
          
          .order-actions button {
            width: 100% !important;
            justify-content: center !important;
          }
        }
      `}</style>
    </div>
  );
}
