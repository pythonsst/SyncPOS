/**
 * Common TypeScript types and interfaces used across the application
 */

// Connection quality types
export type ConnectionQuality = 'strong' | 'weak' | 'offline';

// Pagination types
export type PaginationMode = 'infinite' | 'traditional';

// Category types
export const ALL_CATEGORIES = ["All Menu", "Breads", "Cakes", "Donuts", "Pastries", "Sandwich"] as const;
export type Category = typeof ALL_CATEGORIES[number];

// Status types
export type OrderStatus = "pending" | "preparing" | "ready" | "completed";
export type PrintJobStatus = "queued" | "printing" | "done" | "error" | "conflict";
export type PrintJobType = "receipt" | "kitchen" | "bar";

// UI State types
export interface LoadingState {
  isLoading: boolean;
  error?: string;
}

export interface OptimisticCartState {
  [productId: string]: {
    quantity: number;
    timestamp: number;
  };
}

// Performance monitoring types
export interface PerformanceMetrics {
  searchTime: number;
  renderTime: number;
  cartOperationTime: number;
}

// Error types
export interface AppError {
  code: string;
  message: string;
  timestamp: number;
  context?: Record<string, unknown>;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: number;
}

// Component props base types
export interface BaseComponentProps {
  className?: string;
  style?: React.CSSProperties;
  'data-testid'?: string;
}

// Event handler types
export type AsyncEventHandler<T = Event> = (event: T) => Promise<void>;
export type SyncEventHandler<T = Event> = (event: T) => void;

// Utility types
export type Nullable<T> = T | null;
export type Optional<T> = T | undefined;
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// Configuration types
export interface AppConfig {
  searchDebounceMs: number;
  defaultPageSize: number;
  infiniteScrollThreshold: number;
  connectionCheckInterval: number;
  maxRetries: number;
}

// Constants
export const PERFORMANCE_CONSTANTS = {
  SEARCH_DEBOUNCE_MS: 300,
  DEFAULT_PAGE_SIZE: 24,
  INFINITE_SCROLL_THRESHOLD: 200,
  CONNECTION_CHECK_INTERVAL: 30000,
  MAX_CART_OPERATION_TIME: 100,
  MAX_SEARCH_TIME: 50,
} as const;
