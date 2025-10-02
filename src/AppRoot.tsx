/**
 * Application Root Component
 * 
 * This is the top-level component that initializes the POS application.
 * It handles service worker registration for offline functionality and
 * renders the main application shell.
 * 
 * Features:
 * - Service Worker registration for offline support (production only)
 * - Application shell with routing and navigation
 * - Error boundary and global state management
 */

import AppShell from './app/layout/AppShell';

// Register Service Worker for offline functionality (production only)
// Avoid SW in development to prevent caching issues during development
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('SW registered: ', registration);
      })
      .catch(registrationError => {
        console.log('SW registration failed: ', registrationError);
      });
  });
}

/**
 * Root component that renders the main application shell
 */
export default function AppRoot() {
  return <AppShell />;
}
