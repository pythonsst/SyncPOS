import { useEffect, useState } from "preact/hooks";
import { route } from "preact-router";
import { db } from "@/infra/storage/db";
import { cleanPrintingService } from "@/infra/printing/CleanPrintingService";
import { timeUtils } from "@/shared/utils/timeUtils";
import { notify } from "@/app/components/Toast";
import CRDTVisualization from "@/app/components/CRDTVisualization";

// Import the real Order type
import type { Order, OrderItem as RealOrderItem } from "@/domain/entities/Order";

// Enhanced types for display
interface DisplayOrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  category?: string;
  productId: string;
}

interface OrderRow extends Omit<Order, 'items'> {
  displayItems?: DisplayOrderItem[];
}

const fmtINR = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
});

// Enhanced Print Queue Component
function PrintQueueSection({ orderId: _orderId }: { orderId?: string }) {
  const [printJobs, setPrintJobs] = useState<any[]>([]);

  useEffect(() => {
    const updatePrintJobs = async () => {
      const dbJobs = await db.print_jobs
        .where('status')
        .anyOf(['queued', 'printing', 'error'])
        .toArray();
      
      const jobs = dbJobs.map(job => ({
        ...job,
        printerName: 'Print System',
        printerLocation: 'Ready',
        isActivePrint: job.status === 'printing'
      }));
      
      setPrintJobs(jobs);
    };

    updatePrintJobs();
    const interval = setInterval(updatePrintJobs, 2000);
    return () => clearInterval(interval);
  }, []);

  const colors = {
    gray: {
      100: "#F1F5F9",
      200: "#E2E8F0",
      500: "#64748B",
      700: "#334155",
      800: "#1E293B"
    }
  };

  return (
    <div style={{
      background: "white",
      borderRadius: "20px",
      padding: "20px",
      boxShadow: "0 8px 32px rgba(0,0,0,0.08)",
      marginBottom: "16px"
    }}>
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        marginBottom: '20px' 
      }}>
        <h3 className="print-queue-title" style={{ 
          margin: "0", 
          fontWeight: 900, 
          fontSize: "1.5rem",
          color: colors.gray[800],
          letterSpacing: '-0.025em'
        }}>
          Print Queue
        </h3>
        {printJobs.length > 0 && (
          <div style={{
            background: 'linear-gradient(135deg, #FEF3C7, #FDE68A)',
            color: '#92400E',
            padding: '8px 16px',
            borderRadius: '12px',
            fontSize: '13px',
            fontWeight: '700',
            border: '1px solid #FDE68A',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            {printJobs.length} job{printJobs.length !== 1 ? 's' : ''}
          </div>
        )}
      </div>

      {printJobs.length === 0 ? (
        <div className="print-queue-empty" style={{ 
          textAlign: 'center',
          padding: '40px 32px',
          background: 'linear-gradient(135deg, #F8FAFC 0%, #F1F5F9 100%)',
          borderRadius: '20px',
          border: '1px solid #E2E8F0',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 8px 32px rgba(0,0,0,.08)'
        }}>
          <div style={{
            position: 'absolute',
            top: '-20px',
            right: '-20px',
            width: '80px',
            height: '80px',
            background: 'linear-gradient(135deg, #3B82F6, #1E40AF)',
            borderRadius: '50%',
            opacity: 0.1
          }} />
          <div style={{
            position: 'absolute',
            bottom: '-30px',
            left: '-30px',
            width: '100px',
            height: '100px',
            background: 'linear-gradient(135deg, #10B981, #059669)',
            borderRadius: '50%',
            opacity: 0.1
          }} />
          <div className="print-queue-empty-icon" style={{ 
            fontSize: '56px', 
            marginBottom: '20px',
            position: 'relative',
            zIndex: 1,
            opacity: 0.7,
            filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.1))'
          }}>
            🖨️
          </div>
          <div className="print-queue-empty-title" style={{ 
            fontWeight: '800', 
            marginBottom: '12px',
            fontSize: '20px',
            color: colors.gray[700],
            position: 'relative',
            zIndex: 1,
            letterSpacing: '-0.025em'
          }}>
            No print jobs
          </div>
          <div className="print-queue-empty-subtitle" style={{ 
            fontSize: '16px',
            color: colors.gray[500],
            fontWeight: '500',
            position: 'relative',
            zIndex: 1
          }}>
            All printers are idle and ready
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {printJobs.map((job) => (
            <PrintJobCard key={job.id} job={job} />
          ))}
        </div>
      )}
    </div>
  );
}

// Enhanced Printer Status Component
function PrinterStatusSection() {
  const colors = {
    gray: {
      200: "#E2E8F0",
      800: "#1E293B"
    }
  };

  return (
    <div className="printer-status-section" style={{
      background: "white",
      borderRadius: "20px",
      padding: "24px",
      boxShadow: "0 8px 32px rgba(0,0,0,0.08)",
      marginBottom: "16px"
    }}>
      <h4 className="printer-status-title" style={{ 
        margin: "0 0 20px", 
        fontWeight: 900, 
        fontSize: "1.5rem", 
        color: colors.gray[800],
        letterSpacing: '-0.025em'
      }}>
        Printer Status
      </h4>
      <div style={{ 
        padding: 24,
        background: 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)',
        border: `1px solid ${colors.gray[200]}`,
        borderRadius: '20px',
        boxShadow: '0 8px 32px rgba(0,0,0,.08)'
      }}>
        <div style={{
          padding: '20px',
          background: 'linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 100%)',
          borderRadius: '12px',
          border: '1px solid #0EA5E9',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '16px', fontWeight: '600', color: '#0EA5E9', marginBottom: '8px' }}>
            🖨️ Printing System Active
          </div>
          <div style={{ fontSize: '14px', color: '#6B7280' }}>
            All printers ready for orders
          </div>
        </div>
      </div>
    </div>
  );
}

// Enhanced Print Actions Component
function PrintActionsSection({ 
  orderId: _orderId, 
  onPrintReceipt, 
  onPrintKitchen, 
  printing 
}: { 
  orderId?: string;
  onPrintReceipt: () => void;
  onPrintKitchen: () => void;
  printing: { [key: string]: boolean };
}) {
  const colors = {
    gray: {
      700: "#334155",
      800: "#1E293B"
    }
  };

  return (
    <div className="print-actions-section" style={{
      background: "white",
      borderRadius: "20px",
      padding: "20px",
      boxShadow: "0 8px 32px rgba(0,0,0,0.08)",
      marginBottom: "16px"
    }}>
      <h4 className="print-actions-title" style={{ 
        margin: "0 0 16px", 
        fontWeight: 700, 
        fontSize: "1.25rem", 
        color: colors.gray[800],
        letterSpacing: '-0.025em'
      }}>
        Print Actions
      </h4>
      
      {/* Enhanced Print Buttons */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "20px" }}>
        <button
          onClick={onPrintReceipt}
          disabled={printing.receipt}
          style={{
            background: printing.receipt ? "#e5e7eb" : "linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)",
            color: printing.receipt ? "#6b7280" : "white",
            border: "none",
            padding: "16px 20px",
            borderRadius: "12px",
            fontSize: "16px",
            fontWeight: "700",
            cursor: printing.receipt ? "not-allowed" : "pointer",
            transition: "all 0.3s ease",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            boxShadow: printing.receipt ? "none" : "0 4px 16px rgba(14, 165, 233, 0.3)",
            transform: printing.receipt ? "none" : "translateY(0)",
          }}
          onMouseEnter={(e) => {
            if (!printing.receipt) {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 8px 24px rgba(14, 165, 233, 0.4)";
            }
          }}
          onMouseLeave={(e) => {
            if (!printing.receipt) {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "0 4px 16px rgba(14, 165, 233, 0.3)";
            }
          }}
        >
          {printing.receipt ? (
            <>
              <div style={{
                width: "16px",
                height: "16px",
                border: "2px solid #9ca3af",
                borderTop: "2px solid transparent",
                borderRadius: "50%",
                animation: "spin 1s linear infinite"
              }} />
              Printing Receipt...
            </>
          ) : (
            <>
              🧾 Print Customer Receipt
            </>
          )}
        </button>
        
        <button
          onClick={onPrintKitchen}
          disabled={printing.kitchen}
          style={{
            background: printing.kitchen ? "#e5e7eb" : "linear-gradient(135deg, #10b981 0%, #059669 100%)",
            color: printing.kitchen ? "#6b7280" : "white",
            border: "none",
            padding: "16px 20px",
            borderRadius: "12px",
            fontSize: "16px",
            fontWeight: "700",
            cursor: printing.kitchen ? "not-allowed" : "pointer",
            transition: "all 0.3s ease",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            boxShadow: printing.kitchen ? "none" : "0 4px 16px rgba(16, 185, 129, 0.3)",
            transform: printing.kitchen ? "none" : "translateY(0)",
          }}
          onMouseEnter={(e) => {
            if (!printing.kitchen) {
              e.currentTarget.style.transform = "translateY(-2px)";
              e.currentTarget.style.boxShadow = "0 8px 24px rgba(16, 185, 129, 0.4)";
            }
          }}
          onMouseLeave={(e) => {
            if (!printing.kitchen) {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "0 4px 16px rgba(16, 185, 129, 0.3)";
            }
          }}
        >
          {printing.kitchen ? (
            <>
              <div style={{
                width: "16px",
                height: "16px",
                border: "2px solid #9ca3af",
                borderTop: "2px solid transparent",
                borderRadius: "50%",
                animation: "spin 1s linear infinite"
              }} />
              Printing Kitchen Order...
            </>
          ) : (
            <>
              🍳 Print Kitchen Order
            </>
          )}
        </button>
      </div>

      {/* Pro Tip */}
      <div style={{ 
        padding: 20,
        background: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)',
        border: '1px solid #FBBF24',
        borderRadius: '16px',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute',
          top: '-10px',
          right: '-10px',
          width: '60px',
          height: '60px',
          background: 'linear-gradient(135deg, #F59E0B, #D97706)',
          borderRadius: '50%',
          opacity: 0.1
        }} />
        <div className="pro-tip-content" style={{ 
          fontSize: '16px', 
          color: colors.gray[700], 
          lineHeight: '1.6',
          fontWeight: '500',
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, #F59E0B, #D97706)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
            flexShrink: 0
          }}>
            💡
          </div>
          <div>
            <div style={{ fontWeight: '700', marginBottom: '4px', color: colors.gray[800] }}>
              Pro Tip
            </div>
            <div>
              Print receipts for customers and kitchen orders for the cooking staff. Both will be queued automatically.
            </div>
          </div>
        </div>
      </div>

      {/* Spinning Animation */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

// Print Job Card Component
function PrintJobCard({ job }: { job: any }) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'queued': return '#F59E0B';
      case 'printing': return '#0ea5e9';
      case 'done': return '#10B981';
      case 'error': return '#EF4444';
      default: return '#6B7280';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'receipt': return '🧾';
      case 'kitchen': return '🍳';
      case 'bar': return '🍺';
      default: return '🖨️';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'queued': return '⏳';
      case 'printing': return '🖨️';
      case 'done': return '✅';
      case 'error': return '❌';
      default: return '📋';
    }
  };

  const isActivePrint = job.status === 'printing';

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '16px',
      background: 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)',
      borderRadius: '12px',
      border: `1px solid ${getStatusColor(job.status)}30`,
      marginBottom: '12px',
      boxShadow: '0 4px 12px rgba(0,0,0,.06)',
      transition: 'all 0.3s ease'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '16px' }}>{getTypeIcon(job.type)}</span>
          <span style={{ fontSize: '14px' }}>{getStatusIcon(job.status)}</span>
        </div>
        <div>
          <div style={{ fontSize: '13px', fontWeight: '600', color: '#1F2937', marginBottom: '2px' }}>
            {job.type.toUpperCase()} - {job.orderId.slice(0, 8)}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: '#6B7280' }}>
            <span>Priority: {job.priority}</span>
            {job.printerName && (
              <>
                <span>•</span>
                <span>📟 {job.printerName}</span>
              </>
            )}
            {job.createdAt && (
              <>
                <span>•</span>
                <span>{timeUtils.formatTime(job.createdAt)}</span>
              </>
            )}
          </div>
        </div>
      </div>
      
      <div style={{
        padding: '4px 8px',
        borderRadius: '6px',
        background: isActivePrint ? '#0ea5e9' : (getStatusColor(job.status) + '20'),
        color: isActivePrint ? '#FFFFFF' : getStatusColor(job.status),
        fontSize: '11px',
        fontWeight: '600',
        border: isActivePrint ? '1px solid #0284c7' : `1px solid ${getStatusColor(job.status)}40`,
        animation: isActivePrint ? 'pulse 1.5s ease-in-out infinite' : 'none'
      }}>
        {isActivePrint ? 'PRINTING' : job.status.toUpperCase()}
      </div>
    </div>
  );
}

export default function OrderDetailsPageOptimized({ orderId }: { orderId?: string }) {
  const [order, setOrder] = useState<OrderRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [printing, setPrinting] = useState<{ [key: string]: boolean }>({});
  const [showVisualization, setShowVisualization] = useState(false);

  useEffect(() => {
    loadOrder();
  }, [orderId]);

  const loadOrder = async () => {
    if (!orderId) {
      setLoading(false);
      return;
    }

    try {
      const orderData = await db.orders.get(orderId) as Order;
      if (orderData && orderData.items) {
        // Fetch product details for each item in the order
        const productIds = orderData.items.map(item => item.productId);
        const products = await db.products.bulkGet(productIds);
        
        // Create display items with product names and details
        const displayItems: DisplayOrderItem[] = orderData.items.map((item: RealOrderItem) => {
          const product = products.find(p => p?.id === item.productId);
          return {
            id: item.productId,
            productId: item.productId,
            name: product?.name || `Product ${item.productId}`,
            quantity: item.qty,
            price: item.price,
            category: product?.category || 'Unknown'
          };
        });
        
        setOrder({
          ...orderData,
          displayItems
        });
      } else {
        console.warn("Order not found or has no items:", orderId);
        setOrder(null);
      }
    } catch (error) {
      console.error("Failed to load order:", error);
      notify("Failed to load order details", "error");
    } finally {
      setLoading(false);
    }
  };


  const updateOrderStatus = async (newStatus: "pending" | "preparing" | "ready" | "completed") => {
    if (!order) return;

    try {
      await db.orders.update(order.id, { 
        status: newStatus, 
        updatedAt: Date.now() 
      });
      setOrder({ ...order, status: newStatus, updatedAt: Date.now() });
      notify(`Order ${newStatus}`, "success");
    } catch (error) {
      console.error("Failed to update order:", error);
      notify("Failed to update order", "error");
    }
  };

  const handlePrint = async (type: 'receipt' | 'kitchen') => {
    if (!order) return;

    setPrinting(prev => ({ ...prev, [type]: true }));
    
    try {
      if (type === 'receipt') {
        await cleanPrintingService.printReceipt(order.id);
      } else {
        await cleanPrintingService.printKitchen(order.id);
      }
      notify(`${type} printed successfully`, "success");
    } catch (error) {
      console.error(`Failed to print ${type}:`, error);
      notify(`Failed to print ${type}`, "error");
    } finally {
      // Re-enable button after 2 seconds
      setTimeout(() => {
        setPrinting(prev => ({ ...prev, [type]: false }));
      }, 2000);
    }
  };

  const getStatusInfo = (status: string) => {
    switch (status) {
      case "pending":
        return { 
          text: "Awaiting Kitchen", 
          icon: "⏳", 
          bg: "#FEF3C7", 
          color: "#B45309",
          border: "#F59E0B"
        };
      case "preparing":
        return { 
          text: "Being Prepared", 
          icon: "👨‍🍳", 
          bg: "#E0E7FF", 
          color: "#3730A3",
          border: "#6366F1"
        };
      case "completed":
        return { 
          text: "Ready for Pickup", 
          icon: "✅", 
          bg: "#D1FAE5", 
          color: "#047857",
          border: "#10B981"
        };
      default:
        return { 
          text: status, 
          icon: "📋", 
          bg: "#F3F4F6", 
          color: "#6B7280",
          border: "#D1D5DB"
        };
    }
  };

  if (loading) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)"
      }}>
        <div style={{
          background: "white",
          padding: "2rem",
          borderRadius: "16px",
          boxShadow: "0 8px 32px rgba(0,0,0,0.1)",
          textAlign: "center"
        }}>
          <div style={{ fontSize: "2rem", marginBottom: "1rem" }}>⏳</div>
          <div>Loading order details...</div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)"
      }}>
        <div style={{
          background: "white",
          padding: "2rem",
          borderRadius: "16px",
          boxShadow: "0 8px 32px rgba(0,0,0,0.1)",
          textAlign: "center"
        }}>
          <div style={{ fontSize: "2rem", marginBottom: "1rem" }}>❌</div>
          <div style={{ marginBottom: "1rem" }}>Order not found</div>
          <button
            onClick={() => route("/orders")}
            style={{
              background: "#0ea5e9",
              color: "white",
              border: "none",
              padding: "12px 24px",
              borderRadius: "12px",
              fontSize: "16px",
              fontWeight: "600",
              cursor: "pointer"
            }}
          >
            ← Back to Orders
          </button>
        </div>
      </div>
    );
  }

  const statusInfo = getStatusInfo(order.status);
  const isPending = order.status === "pending";
  const isPreparing = order.status === "preparing";

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)",
      padding: "16px"
    }}>
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        
        {/* Header */}
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "24px",
          flexWrap: "wrap",
          gap: "16px"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <button
              onClick={() => route("/orders")}
              style={{
                background: "white",
                border: "1px solid #e5e7eb",
                borderRadius: "12px",
                padding: "12px",
                cursor: "pointer",
                fontSize: "18px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                transition: "all 0.2s ease"
              }}
            >
              ←
            </button>
            <div>
              <h1 style={{
                margin: 0,
                fontSize: "1.75rem",
                fontWeight: "800",
                color: "#1f2937"
              }}>
                Order #{order.id.slice(0, 8)}
              </h1>
              <p style={{
                margin: "4px 0 0 0",
                color: "#6b7280",
                fontSize: "14px"
              }}>
                {order.updatedAt ? timeUtils.formatRelativeTime(order.updatedAt) : 'Just now'}
              </p>
            </div>
          </div>

          <div style={{
            background: statusInfo.bg,
            color: statusInfo.color,
            padding: "8px 16px",
            borderRadius: "12px",
            fontSize: "12px",
            fontWeight: "700",
            textTransform: "uppercase",
            border: `2px solid ${statusInfo.border}`,
            display: "flex",
            alignItems: "center",
            gap: "8px"
          }}>
            <span style={{ fontSize: "14px" }}>{statusInfo.icon}</span>
            {statusInfo.text}
          </div>
        </div>

        <div className="order-details-grid" style={{
          display: "grid",
          gridTemplateColumns: "1fr 350px",
          gap: "24px",
          alignItems: "start"
        }}>
          
          {/* Main Content */}
          <div className="order-details-main" style={{
            background: "white",
            borderRadius: "16px",
            overflow: "hidden",
            boxShadow: "0 8px 32px rgba(0,0,0,0.08)"
          }}>
            
            {/* Order Items */}
            <div style={{ padding: "24px" }}>
              <h2 style={{
                margin: "0 0 20px 0",
                fontSize: "1.25rem",
                fontWeight: "700",
                color: "#1f2937",
                display: "flex",
                alignItems: "center",
                gap: "8px"
              }}>
                🍽️ Order Items ({order.displayItems?.length || 0})
              </h2>
              
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {order.displayItems && order.displayItems.length > 0 ? (
                  order.displayItems.map((item) => (
                    <div key={item.id} className="order-item" style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "16px",
                    background: "#f9fafb",
                    borderRadius: "12px",
                    border: "1px solid #f3f4f6"
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1 }}>
                      <div style={{
                        width: "40px",
                        height: "40px",
                        background: "#e0f2fe",
                        borderRadius: "8px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "16px"
                      }}>
                        🍽️
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{
                          fontSize: "16px",
                          fontWeight: "600",
                          color: "#1f2937",
                          marginBottom: "4px"
                        }}>
                          {item.name}
                        </div>
                        <div style={{
                          fontSize: "12px",
                          color: "#6b7280"
                        }}>
                          {item.category} • {fmtINR.format(item.price)} each
                        </div>
                      </div>
                    </div>
                    
                    <div className="order-item-right" style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "16px"
                    }}>
                      <div style={{
                        background: "#0ea5e9",
                        color: "white",
                        padding: "4px 8px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: "600"
                      }}>
                        Qty: {item.quantity}
                      </div>
                      <div style={{
                        fontSize: "16px",
                        fontWeight: "700",
                        color: "#1f2937"
                      }}>
                        {fmtINR.format(item.price * item.quantity)}
                      </div>
                    </div>
                  </div>
                  ))
                ) : (
                  <div style={{
                    padding: "40px 20px",
                    textAlign: "center",
                    background: "#f9fafb",
                    borderRadius: "12px",
                    border: "1px solid #f3f4f6"
                  }}>
                    <div style={{ fontSize: "48px", marginBottom: "16px", opacity: 0.6 }}>🍽️</div>
                    <div style={{ fontSize: "18px", fontWeight: "600", color: "#6b7280", marginBottom: "8px" }}>
                      No items found
                    </div>
                    <div style={{ fontSize: "14px", color: "#9ca3af" }}>
                      This order may have been created before item tracking was implemented.
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Order Summary */}
            <div style={{
              padding: "24px",
              borderTop: "1px solid #f3f4f6",
              background: "#f9fafb"
            }}>
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}>
                <span style={{
                  fontSize: "1.25rem",
                  fontWeight: "700",
                  color: "#1f2937"
                }}>
                  Total Amount
                </span>
                <span style={{
                  fontSize: "1.5rem",
                  fontWeight: "800",
                  color: "#0ea5e9"
                }}>
                  {fmtINR.format(order.total)}
                </span>
              </div>
            </div>
          </div>

          {/* Sidebar Actions */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            
            {/* Status Actions */}
            <div style={{
              background: "white",
              borderRadius: "16px",
              padding: "20px",
              boxShadow: "0 8px 32px rgba(0,0,0,0.08)"
            }}>
              <h3 style={{
                margin: "0 0 16px 0",
                fontSize: "1rem",
                fontWeight: "700",
                color: "#1f2937"
              }}>
                Order Actions
              </h3>
              
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {isPending && (
                  <button
                    onClick={() => updateOrderStatus("preparing")}
                    style={{
                      background: "#0ea5e9",
                      color: "white",
                      border: "none",
                      padding: "12px 16px",
                      borderRadius: "8px",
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
                    onClick={() => updateOrderStatus("completed")}
                    style={{
                      background: "#10b981",
                      color: "white",
                      border: "none",
                      padding: "12px 16px",
                      borderRadius: "8px",
                      fontSize: "14px",
                      fontWeight: "600",
                      cursor: "pointer",
                      transition: "all 0.2s ease"
                    }}
                  >
                    ✅ Mark Complete
                  </button>
                )}
              </div>
            </div>

            {/* Enhanced Print Queue */}
            <PrintQueueSection orderId={orderId} />

            {/* Enhanced Printer Status */}
            <PrinterStatusSection />

            {/* Enhanced Print Actions */}
            <PrintActionsSection 
              orderId={orderId}
              onPrintReceipt={() => handlePrint('receipt')}
              onPrintKitchen={() => handlePrint('kitchen')}
              printing={printing}
            />
          </div>
        </div>
      </div>

      {/* CRDT & Printing Visualization - Desktop Only - Collapsible */}
      <div className="desktop-only-visualization" style={{ marginTop: "32px" }}>
        {/* Collapsible Header */}
        <div 
          onClick={() => setShowVisualization(!showVisualization)}
          style={{
            background: "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)",
            borderRadius: "16px",
            padding: "20px",
            marginBottom: showVisualization ? "16px" : "0",
            border: "1px solid #0ea5e920",
            cursor: "pointer",
            transition: "all 0.3s ease",
            boxShadow: showVisualization ? "0 8px 32px rgba(0,0,0,0.08)" : "0 4px 16px rgba(0,0,0,0.04)",
            transform: showVisualization ? "scale(1.01)" : "scale(1)"
          }}
        >
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between"
          }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "12px"
            }}>
              <div style={{
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, #0ea5e9, #0284c7)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px"
              }}>
                📊
              </div>
              <div>
                <h3 style={{
                  margin: 0,
                  fontSize: "1.25rem",
                  fontWeight: "700",
                  color: "#0c4a6e",
                  marginBottom: "4px"
                }}>
                  System Architecture Visualization
                </h3>
                <p style={{
                  margin: 0,
                  fontSize: "14px",
                  color: "#0369a1",
                  opacity: 0.8
                }}>
                  CRDT Conflicts • Print Queue • Vector Clock
                </p>
              </div>
            </div>
            
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "12px"
            }}>
              <div style={{
                padding: "6px 12px",
                background: showVisualization ? "#0ea5e9" : "rgba(14, 165, 233, 0.1)",
                color: showVisualization ? "white" : "#0ea5e9",
                borderRadius: "20px",
                fontSize: "12px",
                fontWeight: "600",
                textTransform: "uppercase",
                transition: "all 0.2s ease"
              }}>
                {showVisualization ? "Expanded" : "Collapsed"}
              </div>
              
              <div style={{
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                background: "rgba(14, 165, 233, 0.1)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "transform 0.3s ease",
                transform: showVisualization ? "rotate(180deg)" : "rotate(0deg)"
              }}>
                <span style={{ fontSize: "16px", color: "#0ea5e9" }}>▼</span>
              </div>
            </div>
          </div>
        </div>

        {/* Collapsible Content */}
        {showVisualization && (
          <div style={{
            animation: "slideDown 0.3s ease-out",
            transformOrigin: "top"
          }}>
            <CRDTVisualization />
          </div>
        )}
      </div>

      {/* Comprehensive Responsive Styles */}
      <style>{`
        /* Desktop Only Visualization */
        .desktop-only-visualization {
          display: block;
        }
        
        /* Hide visualization on tablets and mobile */
        @media (max-width: 1024px) {
          .desktop-only-visualization {
            display: none !important;
          }
        }
        
        /* Smooth slide-down animation */
        @keyframes slideDown {
          0% {
            opacity: 0;
            transform: translateY(-20px) scaleY(0.8);
          }
          50% {
            opacity: 0.5;
            transform: translateY(-10px) scaleY(0.9);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scaleY(1);
          }
        }
        
        /* Tablet Styles */
        @media (max-width: 1024px) {
          .order-details-grid {
            grid-template-columns: 1fr !important;
            gap: 20px !important;
          }
          
          .order-details-container {
            padding: 16px !important;
          }
        }
        
        /* Mobile Landscape & Small Tablet */
        @media (max-width: 768px) {
          .order-details-container {
            padding: 12px !important;
          }
          
          .order-details-header {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 16px !important;
            padding: 16px !important;
          }
          
          .order-details-main {
            border-radius: 16px !important;
          }
          
          /* Fix Order Items Layout on Mobile */
          .order-item {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 16px !important;
            padding: 16px !important;
            border: 1px solid #e5e7eb !important;
            background: #fafafa !important;
          }
          
          .order-item-right {
            width: 100% !important;
            justify-content: space-between !important;
            flex-wrap: wrap !important;
            gap: 12px !important;
          }
          
          /* Printing Components Mobile Optimization */
          .print-queue-section, .printer-status-section, .print-actions-section {
            padding: 16px !important;
            margin-bottom: 12px !important;
            border-radius: 16px !important;
          }
          
          .print-queue-title, .printer-status-title, .print-actions-title {
            font-size: 1.25rem !important;
          }
          
          .order-actions button {
            width: 100% !important;
            padding: 16px !important;
            font-size: 16px !important;
          }
        }
        
        /* Mobile Portrait */
        @media (max-width: 480px) {
          .order-details-container {
            padding: 8px !important;
          }
          
          .order-details-header {
            padding: 12px !important;
            gap: 12px !important;
          }
          
          /* Order Items Mobile Fix */
          .order-item {
            padding: 12px !important;
            gap: 12px !important;
            border-radius: 12px !important;
          }
          
          .order-item-right {
            gap: 8px !important;
          }
          
          /* Print Components Ultra Mobile */
          .print-queue-section, .printer-status-section, .print-actions-section {
            padding: 12px !important;
            margin-bottom: 8px !important;
            border-radius: 12px !important;
          }
          
          .print-queue-title, .printer-status-title {
            font-size: 1.125rem !important;
          }
          
          .print-actions-title {
            font-size: 1rem !important;
          }
          
          /* Print Buttons Mobile */
          .order-actions button {
            padding: 14px !important;
            font-size: 15px !important;
          }
          
          /* Pro Tip Mobile */
          .pro-tip-content {
            flex-direction: column !important;
            text-align: center !important;
            gap: 8px !important;
          }
          
          /* Print Queue Empty State Mobile */
          .print-queue-empty {
            padding: 24px 16px !important;
          }
          
          .print-queue-empty-icon {
            font-size: 48px !important;
            margin-bottom: 16px !important;
          }
          
          .print-queue-empty-title {
            font-size: 18px !important;
            margin-bottom: 8px !important;
          }
          
          .print-queue-empty-subtitle {
            font-size: 14px !important;
          }
        }
        
        /* Ultra Small Mobile */
        @media (max-width: 320px) {
          .order-details-container {
            padding: 4px !important;
          }
          
          .order-item {
            padding: 8px !important;
          }
          
          .print-queue-section, .printer-status-section, .print-actions-section {
            padding: 8px !important;
          }
          
          .order-actions button {
            padding: 12px !important;
            font-size: 14px !important;
          }
        }
        
        /* Print Button Animations */
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
      `}</style>
    </div>
  );
}
