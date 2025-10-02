/**
 * Main Application Entry Point
 * 
 * This is the root entry point for the POS (Point of Sale) application.
 * It initializes the Preact application with global styles and renders
 * the main App component into the DOM.
 * 
 * Features:
 * - Preact-based SPA (Single Page Application)
 * - Responsive design for mobile, tablet, and desktop
 * - Global CSS imports for consistent styling
 */

import { render } from 'preact';
import App from './AppRoot';
import './index.css';           // Global base styles
import './app/responsive.css';  // Responsive design system

// Render the main application
render(<App />, document.getElementById('app') as HTMLElement);
