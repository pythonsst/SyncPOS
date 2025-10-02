import { useEffect, useMemo, useState } from "preact/hooks";
import { db } from "@/infra/storage/db";
import OrderCard from "../../components/OrderCard";

type OrderRow = {
  id: string;
  total: number;
  status: "pending" | "preparing" | "completed" | string;
  updatedAt?: number;
};


/* Professional Design System (Inspired by Blue Sky Eating) */
const TOK = {
  // Primary Colors
  ink: "#111827",
  muted: "#6B7280",
  border: "#E5E7EB",
  surface: "#FFFFFF",
  surfaceAlt: "#FAFAFA",
  
  // System Status Blue-Gray Background
  statusBg: "#F1F5F9",
  statusBorder: "#CBD5E1",
  statusText: "#374151",
  
  // Accent Colors
  accent: "#0ea5e9",
  accentDark: "#0284c7",
  primary: "#0ea5e9",
  primaryLight: "#f0f9ff",
  
  // Unified Status Colors
  success: "#0ea5e9",           // Sky blue for success (unified)
  successLight: "#f0f9ff",      // Light sky blue background (unified)
  warning: "#F59E0B",           // Orange only for warnings
  warningLight: "#FEF3C7",      // Light orange background
  danger: "#EF4444",            // Red only for errors
  dangerLight: "#FEE2E2",       // Light red background
  
  // System Status Dashboard Typography Scale
  fontSizes: {
    xs: "12px",    // Extra small - captions
    sm: "14px",    // Small - secondary text
    base: "16px",  // Base - body text (like dashboard)
    lg: "18px",    // Large - emphasized text
    xl: "20px",    // Extra large - subheadings (like dashboard)
    "2xl": "24px", // 2X large - section headers
    "3xl": "28px", // 3X large - page titles
    "4xl": "32px"  // 4X large - hero text
  },
  
  // Professional Spacing Scale
  spacing: {
    xs: "4px",
    sm: "8px",
    base: "12px",
    lg: "16px",
    xl: "20px",
    "2xl": "24px",
    "3xl": "32px",
    "4xl": "40px"
  }
};

const cardBase = {
  background: TOK.surface,
  borderRadius: 16,
  boxShadow: "0 4px 20px rgba(0,0,0,.08)",
  border: `1px solid ${TOK.border}`,
  transition: "all 0.2s ease",
} as const;

const muted = { color: TOK.muted };

// Use unified color palette
const colors = {
  primary: TOK.primary,
  primaryLight: TOK.primaryLight,
  primaryDark: "#0284c7",
  success: TOK.success,
  successLight: TOK.successLight,
  warning: TOK.warning,
  warningLight: TOK.warningLight,
  accent: "#7C3AED",
  accentLight: "#EDE9FE",
  danger: TOK.danger,
  dangerLight: TOK.dangerLight,
  gray: {
    50: "#F8FAFC",
    100: "#F1F5F9",
    200: "#E2E8F0",
    300: "#CBD5E1",
    400: "#94A3B8",
    500: "#64748B",
    600: "#475569",
    700: "#334155",
    800: "#1E293B",
    900: "#0F172A"
  }
} as const;

const tabs = ["All", "Pending", "Preparing", "Completed"] as const;
type Tab = typeof tabs[number];

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [tab, setTab] = useState<Tab>("All");

  useEffect(() => {
    let mounted = true;
    (async () => {
      // Adjust this query to your Dexie schema if needed
      const rows = await db.orders.orderBy("updatedAt").reverse().toArray();
      if (mounted) setOrders(rows);
    })();
    return () => { mounted = false; };
  }, []);


  const filtered = useMemo(() => {
    if (tab === "All") return orders;
    const key = tab.toLowerCase();
    return orders.filter(o => o.status?.toLowerCase() === key);
  }, [orders, tab]);

  const toPreparing = async (id: string) => {
    await db.orders.update(id, { status: "preparing", updatedAt: Date.now() });
    setOrders(prev => prev.map(o => (o.id === id ? { ...o, status: "preparing", updatedAt: Date.now() } : o)));
  };

  const toCompleted = async (id: string) => {
    await db.orders.update(id, { status: "completed", updatedAt: Date.now() });
    setOrders(prev => prev.map(o => (o.id === id ? { ...o, status: "completed", updatedAt: Date.now() } : o)));
  };



  return (
    <div style={{
      background: "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 50%, #f0f9ff 100%)",
      minHeight: "100vh",
      width: "100%",
      padding: 0,
      margin: 0,
      position: "relative"
    }}>
      {/* Subtle background pattern */}
      <div style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundImage: `radial-gradient(circle at 25% 25%, rgba(14, 165, 233, 0.03) 0%, transparent 50%),
                         radial-gradient(circle at 75% 75%, rgba(14, 165, 233, 0.03) 0%, transparent 50%)`,
        pointerEvents: "none"
      }} />
      <div class="container orders-container" style={{ 
        width: "100%",
        maxWidth: 1400, 
        margin: "0 auto", 
        padding: "clamp(16px, 4vw, 40px)"
      }}>
      
      {/* Enhanced Header */}
      <div className="orders-header" style={{ 
        display: "flex", 
        alignItems: "center", 
        justifyContent: "space-between", 
        marginBottom: 32,
        padding: "24px 0"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{
            width: "48px",
            height: "48px",
            borderRadius: "12px",
            background: "linear-gradient(135deg, #0ea5e9, #0284c7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "white",
            fontSize: "20px",
            fontWeight: "700"
          }}>
            📋
          </div>
          <div>
            <h2 className="orders-title" style={{ 
              margin: 0, 
              fontWeight: 800, 
              fontSize: "2.25rem",
              color: colors.gray[800],
              letterSpacing: "-0.025em"
            }}>
              Recent Orders
            </h2>
            <p style={{ 
              margin: "6px 0 0 0", 
              color: colors.gray[500], 
              fontSize: "16px",
              fontWeight: "500"
            }}>
              Manage and track your orders
            </p>
          </div>
        </div>

        {/* Enhanced Tabs */}
        <div className="orders-tabs" style={{
          display: "inline-flex", 
          background: colors.gray[100], 
          borderRadius: 12, 
          padding: 6,
          border: `1px solid ${colors.gray[200]}`,
          boxShadow: "0 2px 4px rgba(0,0,0,.05)"
        }}>
          {tabs.map(t => {
            const active = t === tab;
            return (
              <button
                key={t}
                onClick={() => setTab(t)}
                style={{
                  padding: "12px 20px",
                  borderRadius: 8,
                  border: "none",
                  background: active ? "#fff" : "transparent",
                  color: active ? colors.primaryDark : colors.gray[600],
                  fontWeight: active ? 700 : 600,
                  fontSize: "16px",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  boxShadow: active ? "0 4px 12px rgba(59, 130, 246, 0.15)" : "none",
                  position: "relative"
                }}
              >
                {t}
                {active && (
                  <div style={{
                    position: "absolute",
                    bottom: "-2px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    width: "20px",
                    height: "3px",
                    background: colors.primary,
                    borderRadius: "2px"
                  }} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Orders list */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: "1200px", margin: "0 auto" }}>
        {filtered.length === 0 && (
          <div style={{ ...cardBase, padding: 24, textAlign: "center" }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🧾</div>
            <div style={{ fontWeight: 700, marginBottom: 6 }}>No orders to show</div>
            <div style={{ ...muted, fontSize: 13 }}>Try a different filter.</div>
          </div>
        )}

        {filtered.map((o) => (
          <OrderCard
            key={o.id}
            order={o}
            onPrepare={() => toPreparing(o.id)}
            onComplete={() => toCompleted(o.id)}
          />
        ))}
      </div>

      {/* Conflict Resolution Section - Coming Soon */}
      <div style={{
        marginTop: "32px",
        padding: "24px",
        background: "linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)",
        borderRadius: "20px",
        border: "1px solid #FBBF24",
        textAlign: "center",
        maxWidth: "1200px",
        margin: "32px auto 0"
      }}>
        <div style={{ fontSize: "32px", marginBottom: "16px" }}>⚠️</div>
        <h3 style={{
          margin: "0 0 12px 0",
          fontWeight: "800",
          fontSize: "1.5rem",
          color: colors.gray[800]
        }}>
          Conflict Resolution Hub
        </h3>
        <p style={{
          margin: 0,
          color: colors.gray[600],
          fontSize: "16px",
          fontWeight: "500"
        }}>
          CRDT conflicts and sync issues will be displayed here. Click on any order to view details and manage printing.
        </p>
      </div>
      </div>
    </div>
  );
}

