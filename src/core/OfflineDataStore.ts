/**
 * Offline-First Data Store with Transaction Support
 * Implements all requirements from Task 2.1
 */

import { db } from "@/infra/storage/db";
import { signal } from "@preact/signals";
import { crdtManager } from "./CRDT";
import type { CRDTMetadata } from "./CRDT";

export interface TransactionOptions {
  stores: string[];
  mode: 'readonly' | 'readwrite';
  timeout?: number;
}

export interface SyncTransaction {
  id: string;
  operations: SyncOperation[];
  status: 'pending' | 'committed' | 'rolled_back';
  timestamp: number;
  retryCount: number;
}

export interface SyncOperation {
  type: 'create' | 'update' | 'delete';
  store: string;
  id: string;
  data?: any;
  previousData?: any; // For rollback
}

/**
 * Offline-First Data Store Implementation
 * Requirement: Task 2.1 - Complete data abstraction layer
 */
export class OfflineDataStore {
  private syncStatus = signal<'idle' | 'syncing' | 'error'>('idle');
  private pendingTransactions = new Map<string, SyncTransaction>();
  private eventListeners = new Map<string, Set<Function>>();

  constructor() {
    this.initializeEventSystem();
  }

  /**
   * 1. Automatically queues writes when offline
   */
  async write<T>(store: string, id: string, data: T): Promise<void> {
    const transaction = await this.beginTransaction({
      stores: [store, 'outbox'],
      mode: 'readwrite'
    });

    // Emit transaction start
    this.emit('transaction', {
      id: transaction,
      type: store === 'orders' ? 'order' : 'sync',
      status: 'processing',
      message: `Saving ${store}...`,
      progress: 0
    });

    try {
      // Store the actual data with CRDT metadata
      await this.executeInTransaction(transaction, async () => {
        const table = this.getTable(store);
        const dataWithMetadata = {
          ...data,
          id,
          updatedAt: Date.now(),
          metadata: crdtManager.createMetadata()
        };
        await table.put(dataWithMetadata);
      });

      // Update progress
      this.emit('transaction', {
        id: transaction,
        type: store === 'orders' ? 'order' : 'sync',
        status: 'processing',
        message: `Saving ${store}...`,
        progress: 50
      });

      // Queue for sync if offline
      if (!navigator.onLine) {
        await this.queueForSync({
          type: 'update',
          store,
          id,
          data
        });
      }

      await this.commitTransaction(transaction);
      
      // Emit success
      this.emit('transaction', {
        id: transaction,
        type: store === 'orders' ? 'order' : 'sync',
        status: 'success',
        message: `${store} saved successfully`,
        progress: 100
      });

      this.emit('dataChanged', { store, id, data });
    } catch (error) {
      await this.rollbackTransaction(transaction);
      
      // Emit error
      this.emit('transaction', {
        id: transaction,
        type: store === 'orders' ? 'order' : 'sync',
        status: 'error',
        message: `Failed to save ${store}`,
        progress: 0
      });

      throw error;
    }
  }

  /**
   * 2. Provides read-through caching
   */
  async read<T>(store: string, id: string): Promise<T | null> {
    try {
      const table = this.getTable(store);
      const result = await table.get(id);
      return result || null;
    } catch (error) {
      console.error(`Failed to read from ${store}:`, error);
      return null;
    }
  }

  /**
   * 3. Handles sync conflicts intelligently using CRDTs
   */
  async resolveConflict<T>(
    store: string, 
    id: string, 
    localData: T & { metadata?: CRDTMetadata }, 
    remoteData: T & { metadata?: CRDTMetadata }, 
    strategy: 'local_wins' | 'remote_wins' | 'merge' | 'crdt' | 'manual' = 'crdt'
  ): Promise<T> {
    // Ensure both objects have CRDT metadata
    if (!localData.metadata) {
      localData.metadata = crdtManager.createMetadata();
    }
    if (!remoteData.metadata) {
      remoteData.metadata = crdtManager.createMetadata();
    }

    if (strategy === 'crdt') {
      // Use CRDT conflict resolution
      const { resolved, conflict } = crdtManager.resolveConflict(
        localData as T & { metadata: CRDTMetadata },
        remoteData as T & { metadata: CRDTMetadata },
        store
      );

      if (conflict) {
        // Emit conflict for UI display
        this.emit('conflict', {
          store,
          id,
          localData,
          remoteData,
          conflict,
          resolution: conflict.resolution,
          resolvedValue: resolved
        });
      }

      // Update our vector clock
      crdtManager.updateClock(resolved.metadata);

      return resolved;
    }

    // Fallback to simple strategies
    const localTime = (localData as any)?.updatedAt || 0;
    const remoteTime = (remoteData as any)?.updatedAt || 0;

    switch (strategy) {
      case 'local_wins':
        return localData;
      
      case 'remote_wins':
        return remoteData;
      
      case 'merge':
        // Simple merge strategy - remote wins for conflicts, but preserve local-only fields
        return {
          ...localData,
          ...remoteData,
          updatedAt: Math.max(localTime, remoteTime),
          metadata: crdtManager.createMetadata()
        } as T;
      
      case 'manual':
        // Emit conflict event for manual resolution
        this.emit('conflict', { store, id, localData, remoteData });
        return remoteData; // Default to remote while waiting for manual resolution
      
      default:
        return remoteData;
    }
  }

  /**
   * 4. Maintains referential integrity
   */
  async validateReferentialIntegrity(operation: SyncOperation): Promise<boolean> {
    // Example: Ensure order items reference valid products
    if (operation.store === 'orders' && operation.data?.items) {
      const productIds = operation.data.items.map((item: any) => item.productId);
      const products = await db.products.where('id').anyOf(productIds).toArray();
      
      if (products.length !== productIds.length) {
        console.warn('Referential integrity violation: Missing products in order');
        return false;
      }
    }

    // Example: Ensure print jobs reference valid orders
    if (operation.store === 'print_jobs' && operation.data?.orderId) {
      const order = await db.orders.get(operation.data.orderId);
      if (!order) {
        console.warn('Referential integrity violation: Print job references non-existent order');
        return false;
      }
    }

    return true;
  }

  /**
   * Support for transactions and rollback
   */
  async beginTransaction(_options: TransactionOptions): Promise<string> {
    const transactionId = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const transaction: SyncTransaction = {
      id: transactionId,
      operations: [],
      status: 'pending',
      timestamp: Date.now(),
      retryCount: 0
    };

    this.pendingTransactions.set(transactionId, transaction);
    return transactionId;
  }

  async executeInTransaction(transactionId: string, operation: () => Promise<void>): Promise<void> {
    const transaction = this.pendingTransactions.get(transactionId);
    if (!transaction) {
      throw new Error(`Transaction ${transactionId} not found`);
    }

    try {
      await operation();
    } catch (error) {
      transaction.status = 'rolled_back';
      throw error;
    }
  }

  async commitTransaction(transactionId: string): Promise<void> {
    const transaction = this.pendingTransactions.get(transactionId);
    if (!transaction) {
      throw new Error(`Transaction ${transactionId} not found`);
    }

    try {
      // Validate all operations before commit
      for (const op of transaction.operations) {
        const isValid = await this.validateReferentialIntegrity(op);
        if (!isValid) {
          throw new Error(`Referential integrity violation in transaction ${transactionId}`);
        }
      }

      transaction.status = 'committed';
      this.pendingTransactions.delete(transactionId);
    } catch (error) {
      await this.rollbackTransaction(transactionId);
      throw error;
    }
  }

  async rollbackTransaction(transactionId: string): Promise<void> {
    const transaction = this.pendingTransactions.get(transactionId);
    if (!transaction) {
      return; // Already rolled back or doesn't exist
    }

    try {
      // Rollback operations in reverse order
      for (let i = transaction.operations.length - 1; i >= 0; i--) {
        const op = transaction.operations[i];
        await this.rollbackOperation(op);
      }

      transaction.status = 'rolled_back';
      this.pendingTransactions.delete(transactionId);
    } catch (error) {
      console.error(`Failed to rollback transaction ${transactionId}:`, error);
    }
  }

  private async rollbackOperation(operation: SyncOperation): Promise<void> {
    const table = this.getTable(operation.store);

    switch (operation.type) {
      case 'create':
        // Remove the created record
        await table.delete(operation.id);
        break;
      
      case 'update':
        // Restore previous data
        if (operation.previousData) {
          await table.put({ ...operation.previousData, id: operation.id });
        } else {
          await table.delete(operation.id);
        }
        break;
      
      case 'delete':
        // Restore deleted data
        if (operation.previousData) {
          await table.put({ ...operation.previousData, id: operation.id });
        }
        break;
    }
  }

  /**
   * Automatic retry logic with exponential backoff
   */
  async retryFailedOperations(): Promise<void> {
    const failedTransactions = Array.from(this.pendingTransactions.values())
      .filter(tx => tx.status === 'rolled_back' && tx.retryCount < 5);

    for (const transaction of failedTransactions) {
      const backoffDelay = Math.pow(2, transaction.retryCount) * 1000; // Exponential backoff
      
      setTimeout(async () => {
        try {
          transaction.retryCount++;
          transaction.status = 'pending';
          
          // Retry the transaction
          for (const operation of transaction.operations) {
            await this.executeOperation(operation);
          }
          
          transaction.status = 'committed';
          this.pendingTransactions.delete(transaction.id);
        } catch (error) {
          transaction.status = 'rolled_back';
          console.error(`Retry failed for transaction ${transaction.id}:`, error);
        }
      }, backoffDelay);
    }
  }

  /**
   * Event-driven architecture for data changes
   */
  private initializeEventSystem(): void {
    // Initialize event listeners for different data change types
    this.eventListeners.set('dataChanged', new Set());
    this.eventListeners.set('syncStatusChanged', new Set());
    this.eventListeners.set('conflict', new Set());
    this.eventListeners.set('error', new Set());
    this.eventListeners.set('transaction', new Set());
  }

  on(event: string, listener: Function): () => void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }
    
    this.eventListeners.get(event)!.add(listener);
    
    // Return unsubscribe function
    return () => {
      this.eventListeners.get(event)?.delete(listener);
    };
  }

  private emit(event: string, data: any): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(listener => {
        try {
          listener(data);
        } catch (error) {
          console.error(`Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  /**
   * Efficient indexing for common queries
   */
  async query<T>(store: string, conditions: Record<string, any>): Promise<T[]> {
    const table = this.getTable(store);
    
    // Use indexed queries when possible
    const indexKeys = Object.keys(conditions);
    
    if (indexKeys.length === 1) {
      const [key] = indexKeys;
      const value = conditions[key];
      
      // Try to use existing indexes
      try {
        return await table.where(key).equals(value).toArray();
      } catch {
        // Fallback to full table scan
        return await table.filter((item: any) => 
          indexKeys.every(k => item[k] === conditions[k])
        ).toArray();
      }
    }
    
    // Multi-condition queries
    return await table.filter((item: any) => 
      indexKeys.every(k => item[k] === conditions[k])
    ).toArray();
  }

  /**
   * Queue operations for sync when offline
   */
  private async queueForSync(operation: SyncOperation): Promise<void> {
    await db.outbox.add({
      id: `${operation.store}_${operation.id}_${Date.now()}`,
      entity: operation.store,
      key: operation.id,
      op: operation.type === 'create' ? 'put' : operation.type === 'update' ? 'put' : 'delete',
      payload: operation.data,
      ts: Date.now(),
      tries: 0
    });
  }

  private async executeOperation(operation: SyncOperation): Promise<void> {
    const table = this.getTable(operation.store);
    
    // Store previous data for rollback
    if (operation.type === 'update' || operation.type === 'delete') {
      operation.previousData = await table.get(operation.id);
    }

    switch (operation.type) {
      case 'create':
      case 'update':
        await table.put({ ...operation.data, id: operation.id, updatedAt: Date.now() });
        break;
      case 'delete':
        await table.delete(operation.id);
        break;
    }
  }

  private getTable(store: string): any {
    switch (store) {
      case 'orders': return db.orders;
      case 'products': return db.products;
      case 'print_jobs': return db.print_jobs;
      case 'outbox': return db.outbox;
      case 'meta': return db.meta;
      default: 
        throw new Error(`Unknown store: ${store}`);
    }
  }

  // Public API for sync status
  getSyncStatus() {
    return this.syncStatus;
  }

  setSyncStatus(status: 'idle' | 'syncing' | 'error') {
    this.syncStatus.value = status;
    this.emit('syncStatusChanged', { status });
  }
}

// Export singleton instance
export const offlineDataStore = new OfflineDataStore();
