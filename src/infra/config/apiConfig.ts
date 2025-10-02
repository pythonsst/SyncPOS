// API Configuration for POS System
export interface ApiConfig {
  baseUrl: string;
  apiKey?: string;
  timeout: number;
  retries: number;
  syncInterval: number;
  enableHealthCheck: boolean;
  enableMetrics: boolean;
}

export const defaultApiConfig: ApiConfig = {
  baseUrl: import.meta.env.VITE_API_BASE_URL || 'https://api.pos-system.com',
  apiKey: import.meta.env.VITE_API_KEY,
  timeout: 10000,
  retries: 3,
  syncInterval: 30000, // 30 seconds
  enableHealthCheck: true,
  enableMetrics: true
};

export const developmentApiConfig: ApiConfig = {
  ...defaultApiConfig,
  baseUrl: 'http://localhost:3001', // Mock server port
  syncInterval: 5000, // 5 seconds for development
};

export const productionApiConfig: ApiConfig = {
  ...defaultApiConfig,
  baseUrl: 'https://api.pos-system.com',
  syncInterval: 60000, // 1 minute for production
};

export function getApiConfig(): ApiConfig {
  const env = import.meta.env.MODE;
  
  switch (env) {
    case 'development':
      return developmentApiConfig;
    case 'production':
      return productionApiConfig;
    default:
      return defaultApiConfig;
  }
}

