export interface ApiPort {
  pushOutbox(items: any[]): Promise<{ ackIds: string[] }>;
  pullDeltas(since: number): Promise<{ orders: any[]; products: any[]; lastSyncedAt: number }>;
  
  // Enhanced API methods for better functionality
  getProducts?(category?: string, search?: string): Promise<any[]>;
  updateOrderStatus?(orderId: string, status: string): Promise<void>;
  getOrderStatus?(orderId: string): Promise<any>;
  healthCheck?(): Promise<boolean>;
}
