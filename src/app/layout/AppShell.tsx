import { Router, Route } from "preact-router";
import { useEffect, useState } from "preact/hooks";
import { effect } from "@preact/signals";

import CatalogPage from "../routes/catalog/CatalogPage";
import CartPage from "../routes/cart/CartPage";
import OrdersListPage from "../routes/orders/OrdersListPage";
import OrderDetailsPage from "../routes/orders/OrderDetailsPage";

import { cartCount, cartPulse } from "@/app/state/cart.signal";
import ToastHost from "@/app/components/Toast";
import { reportError } from "@/shared/errors/errorBus";
import ErrorBanner from "@/app/components/ErrorBanner";
import ErrorBoundary from "@/app/components/ErrorBoundary";
import { useConnectionQuality } from "@/shared/hooks/useConnectionQuality";

export default function AppShell() {
  const connectionQuality = useConnectionQuality();
  const [path, setPath] = useState<string>(location.pathname);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Connection quality is now handled by the useConnectionQuality hook
  
  // Handle scroll effects for header
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      setIsScrolled(scrollTop > 20);
    };
    
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Handle mobile menu
  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  // Close mobile menu when route changes
  useEffect(() => {
    closeMobileMenu();
  }, [path]);

  // Handle escape key to close menu
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeMobileMenu();
      }
    };
    
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  // Prevent body scroll when menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);


  // global error listeners
  useEffect(() => {
    const onRej = (e: PromiseRejectionEvent) => reportError(e.reason, "unhandledrejection");
    const onErr = (e: ErrorEvent) => reportError(e.error ?? e.message, "window.error");
    addEventListener("unhandledrejection", onRej);
    addEventListener("error", onErr);
    return () => {
      removeEventListener("unhandledrejection", onRej);
      removeEventListener("error", onErr);
    };
  }, []);

  // brief pulse on Cart when an item is added
  useEffect(() => {
    let first = true;
    const dispose = effect(() => {
      void cartPulse.value; // subscribe
      if (first) { first = false; return; }
      // Cart pulse animation handled by CSS classes
    });
    return () => { dispose(); };
  }, []);

  return (
    <div style={{ margin: 0, padding: 0, width: "100%" }}>
      <nav class={`nav ${isScrolled ? 'scrolled' : ''}`}>
        {/* Desktop Navigation */}
        <div class="desktop-nav">
          {/* Left side - Logo/Brand and Breadcrumbs */}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            flex: "1",
            minWidth: "0"
          }}>
            {/* Brand/Logo */}
            <a 
              href="/" 
              style={{
                fontSize: "20px",
                fontWeight: "800",
                color: "#0ea5e9",
                textDecoration: "none",
                whiteSpace: "nowrap"
              }}
            >
              🏪 POS
            </a>
            
            {/* Breadcrumb Navigation */}
            <div 
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "14px",
                color: "#6b7280",
                overflow: "hidden"
              }}
            >
              {path !== "/" && (
                <>
                  <span>→</span>
                  <span style={{ 
                    fontWeight: "600", 
                    color: "#374151",
                    textTransform: "capitalize"
                  }}>
                    {path === "/cart" ? "Shopping Cart" :
                     path === "/orders" ? "Order History" :
                     path.startsWith("/orders/") ? "Order Details" :
                     path.replace("/", "").replace("-", " ")}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Center - Main Navigation */}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "8px"
          }}>
            <a href="/" class={path === "/" ? "active" : ""}>
              <span>📦</span>
              <span>Catalog</span>
            </a>

            <a href="/cart" class={path.startsWith("/cart") ? "active" : ""} aria-label={`Cart (${cartCount.value})`}>
              <span>🛒</span>
              <span>Cart</span>
              {cartCount.value > 0 && <span class="pill">{cartCount.value}</span>}
            </a>

            <a href="/orders" class={path.startsWith("/orders") ? "active" : ""}>
              <span>📋</span>
              <span>Orders</span>
            </a>
          </div>

          {/* Right side - Status and Actions */}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "12px"
          }}>
            {/* Connection Status */}
            <div 
              class={`online-status ${
                connectionQuality === 'strong' ? 'online' : 
                connectionQuality === 'weak' ? 'weak' : 'offline'
              }`} 
              title={
                connectionQuality === 'strong' ? "Online - Strong Connection" : 
                connectionQuality === 'weak' ? "Online - Weak Connection" : "Offline - No Internet Connection"
              }
            >
              <div class="status-indicator">
                <div class="status-dot"></div>
                <span class="status-text">
                  {connectionQuality === 'strong' ? "Online" : 
                   connectionQuality === 'weak' ? "Weak" : "Offline"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Navigation */}
        <div class="mobile-nav">
          {/* Mobile Brand */}
          <a 
            href="/" 
            style={{
              fontSize: "18px",
              fontWeight: "800",
              color: "#0ea5e9",
              textDecoration: "none"
            }}
          >
            🏪 POS
          </a>

          {/* Mobile Actions */}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "12px"
          }}>
            {/* Cart Badge for Mobile */}
            {cartCount.value > 0 && (
              <a 
                href="/cart" 
                style={{
                  position: "relative",
                  padding: "8px",
                  borderRadius: "50%",
                  background: "rgba(14, 165, 233, 0.1)",
                  color: "#0ea5e9",
                  textDecoration: "none",
                  fontSize: "20px"
                }}
              >
                🛒
                <span style={{
                  position: "absolute",
                  top: "0",
                  right: "0",
                  background: "#ef4444",
                  color: "white",
                  borderRadius: "50%",
                  width: "20px",
                  height: "20px",
                  fontSize: "12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: "700"
                }}>
                  {cartCount.value}
                </span>
              </a>
            )}

            {/* Connection Status Mobile */}
            <div 
              class={`online-status mobile ${
                connectionQuality === 'strong' ? 'online' : 
                connectionQuality === 'weak' ? 'weak' : 'offline'
              }`}
            >
              <div class="status-dot"></div>
            </div>

            {/* Hamburger Menu Button */}
            <button
              onClick={toggleMobileMenu}
              class="hamburger-btn"
              aria-label="Toggle navigation menu"
              style={{
                background: "none",
                border: "none",
                padding: "8px",
                cursor: "pointer",
                display: "flex",
                flexDirection: "column",
                gap: "3px",
                borderRadius: "6px"
              }}
            >
              <span class={`hamburger-line ${isMobileMenuOpen ? 'open' : ''}`}></span>
              <span class={`hamburger-line ${isMobileMenuOpen ? 'open' : ''}`}></span>
              <span class={`hamburger-line ${isMobileMenuOpen ? 'open' : ''}`}></span>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <>
          {/* Backdrop */}
          <div 
            class="mobile-menu-backdrop"
            onClick={closeMobileMenu}
            style={{
              position: "fixed",
              top: "0",
              left: "0",
              right: "0",
              bottom: "0",
              background: "rgba(0, 0, 0, 0.5)",
              zIndex: "999",
              animation: "fadeIn 0.3s ease"
            }}
          />
          
          {/* Menu Panel */}
          <div 
            class="mobile-menu-panel"
            style={{
              position: "fixed",
              top: "0",
              right: "0",
              bottom: "0",
              width: "280px",
              background: "linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)",
              zIndex: "1001",
              padding: "80px 24px 24px",
              boxShadow: "-4px 0 24px rgba(0, 0, 0, 0.15)",
              animation: "slideInRight 0.3s ease",
              overflow: "auto"
            }}
          >
            {/* Menu Items */}
            <div style={{
              display: "flex",
              flexDirection: "column",
              gap: "8px"
            }}>
              <a 
                href="/" 
                class={`mobile-menu-item ${path === "/" ? "active" : ""}`}
                onClick={closeMobileMenu}
              >
                <span class="menu-icon">📦</span>
                <span class="menu-text">Catalog</span>
                <span class="menu-arrow">→</span>
              </a>

              <a 
                href="/cart" 
                class={`mobile-menu-item ${path.startsWith("/cart") ? "active" : ""}`}
                onClick={closeMobileMenu}
              >
                <span class="menu-icon">🛒</span>
                <span class="menu-text">Shopping Cart</span>
                {cartCount.value > 0 && (
                  <span class="menu-badge">{cartCount.value}</span>
                )}
                <span class="menu-arrow">→</span>
              </a>

              <a 
                href="/orders" 
                class={`mobile-menu-item ${path.startsWith("/orders") ? "active" : ""}`}
                onClick={closeMobileMenu}
              >
                <span class="menu-icon">📋</span>
                <span class="menu-text">Order History</span>
                <span class="menu-arrow">→</span>
              </a>
            </div>

            {/* Menu Footer */}
            <div style={{
              marginTop: "40px",
              padding: "20px 0",
              borderTop: "1px solid #e2e8f0"
            }}>
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                color: "#6b7280",
                fontSize: "14px"
              }}>
                <div 
                  class={`online-status ${
                    connectionQuality === 'strong' ? 'online' : 
                    connectionQuality === 'weak' ? 'weak' : 'offline'
                  }`}
                >
                  <div class="status-indicator">
                    <div class="status-dot"></div>
                    <span class="status-text">
                      {connectionQuality === 'strong' ? "Online" : 
                       connectionQuality === 'weak' ? "Weak Connection" : "Offline"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* surface the latest error as a banner */}
      <ErrorBanner />

      <ErrorBoundary>
        <main class="main-content" style={{ width: "100%", margin: 0, padding: 0 }}>
          <Router onChange={(e: any) => setPath(e.url || location.pathname)}>
            <Route path="/" component={CatalogPage} />
            <Route path="/cart" component={CartPage} />
            <Route path="/orders" component={OrdersListPage} />
            <Route path="/orders/:orderId" component={OrderDetailsPage} />
          </Router>
        </main>
      </ErrorBoundary>

      {/* floating view-cart on small screens */}
      {cartCount.value > 0 && !path.startsWith("/cart") && (
        <a class="fab-cart" href="/cart">View cart · {cartCount.value}</a>
      )}

      <ToastHost />
    </div>
  );
}
