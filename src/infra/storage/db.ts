/**
 * Database Schema and Configuration
 * 
 * This file defines the IndexedDB database schema using Dexie ORM.
 * It includes all data types and table definitions for the POS system.
 * 
 * Features:
 * - Offline-first data storage with IndexedDB
 * - CRDT (Conflict-free Replicated Data Types) support
 * - Print job queue management
 * - Sync outbox for offline operations
 * - Error logging and debugging
 */

import Dexie, { type Table } from 'dexie';
import type { Product } from "../../domain/entities/Product";
import type { Order } from "../../domain/entities/Order";
import type { OutboxItem } from '@/application/ports/OutboxRepo';
/**
 * Print Job Entity
 * Represents a print job in the queue with priority and CRDT support
 */
export type PrintJob = { 
  id: string;                                                    // Unique job identifier
  orderId: string;                                              // Associated order ID
  type: "receipt" | "kitchen" | "bar";                         // Print destination type
  priority: 1 | 2 | 3;                                         // Priority level (3=high, 2=medium, 1=low)
  status: "queued" | "printing" | "done" | "error" | "conflict"; // Current job status
  attempts: number;                                             // Number of print attempts
  lastError?: string;                                           // Last error message if failed
  createdAt: number;                                            // Job creation timestamp
  printerId?: string;                                           // Target printer ID
  content?: string;                                             // Print content/template
  
  // CRDT (Conflict-free Replicated Data Types) fields for distributed systems
  lamportTimestamp?: number;                                    // Logical clock for ordering
  deviceId?: string;                                            // Originating device ID
  vectorClock?: Record<string, number>;                         // Vector clock for conflict resolution
  updatedAt?: number;                                           // Last update timestamp
  conflictResolution?: 'server' | 'client' | 'merge';          // How conflicts were resolved
  resolvedBy?: string;                                          // Device that resolved conflict
  resolvedAt?: number;                                          // When conflict was resolved
  isOffline?: boolean;                                          // Created while offline
};
/**
 * Sync Outbox Entity
 * Stores operations to be synchronized when online
 */
export type Outbox = { 
  id: string;                                    // Unique operation ID
  entity: "orders" | "products";                // Entity type being synced
  op: "put" | "patch" | "delete";              // Operation type
  key: string;                                   // Entity key/ID
  payload: any;                                  // Operation data
  ts: number;                                    // Timestamp
  tries: number;                                 // Retry attempts
};

/**
 * Error Log Entity
 * Stores application errors for debugging
 */
export type ErrorLog = {
  id: string;        // Unique error ID (UUID)
  kind: string;      // Error category/type
  message: string;   // Error message
  where?: string;    // Location where error occurred
  ts: number;        // Timestamp when error occurred
};
export type CRDTEntity = {
  id: string;
  type: 'order' | 'product' | 'payment' | 'inventory' | 'customer' | 'print_job';
  data: any;
  lamportTimestamp: number;
  deviceId: string;
  vectorClock: Record<string, number>;
  status: 'active' | 'deleted' | 'conflict' | 'merged';
  version: number;
  createdAt: number;
  updatedAt: number;
  lastSeen: number;
  conflictResolution?: 'server' | 'client' | 'merge';
  resolvedBy?: string;
  resolvedAt?: number;
  isLocal: boolean;
  syncStatus: 'pending' | 'synced' | 'failed';
};

export class AppDB extends Dexie {
  products!: Table<Product,string>;
  orders!: Table<Order,string>;
  error_logs!: Table<ErrorLog, string>;
  outbox!: Table<OutboxItem, string>;
  print_jobs!: Table<PrintJob,string>;
  crdt_entities!: Table<CRDTEntity, string>;
  meta!: Table<{key:string; value:any},string>;
  constructor(){
    super("posdb");
    
    // Version 1: Initial schema
    this.version(1).stores({
      products:   "id, name, categoryId, updatedAt, *searchTokens",
      orders:     "id, status, updatedAt",
      error_logs: "id, ts, kind",
      outbox:     "id, entity, ts",
      print_jobs: "id, orderId, priority, status, createdAt",
      crdt_entities: "id, type, deviceId, status, syncStatus, createdAt",
      meta:       "key"
    });
    
    // Version 2: Add isLocal index to crdt_entities
    this.version(2).stores({
      products:   "id, name, categoryId, updatedAt, *searchTokens",
      orders:     "id, status, updatedAt",
      error_logs: "id, ts, kind",
      outbox:     "id, entity, ts",
      print_jobs: "id, orderId, priority, status, createdAt",
      crdt_entities: "id, type, deviceId, status, syncStatus, createdAt, isLocal",
      meta:       "key"
    }).upgrade(async (tx) => {
      // Migration: Add isLocal field to existing crdt_entities
      const entities = await tx.table('crdt_entities').toArray();
      for (const entity of entities) {
        if (entity.isLocal === undefined) {
          entity.isLocal = false; // Default to false for existing entities
          await tx.table('crdt_entities').put(entity);
        }
      }
    });
  }
}
export const db = new AppDB();

export async function seedProductsIfEmpty() {
  const count = await db.products.count();
  if (count) return;
  
  console.log("🌱 Seeding realistic bakery products...");
  
  try {
    // Try to load from JSON file first
    const response = await fetch('/products-1000.json');
    const productsData = await response.json();
    
    const now = Date.now();
    const items: Product[] = productsData.map((item: any) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      categoryId: item.category?.toLowerCase() || 'general',
      searchTokens: [
        item.name.toLowerCase(),
        item.category?.toLowerCase() || 'general',
        item.id.toLowerCase(),
        ...item.name.toLowerCase().split(' ')
      ],
      updatedAt: now,
      available: item.available !== false,
      category: item.category,
      description: item.description
    }));
    
    await db.products.bulkAdd(items);
    console.log(`✅ Seeded ${items.length} realistic bakery products`);
    
    // Log category breakdown
    const breakdown: { [key: string]: number } = {};
    items.forEach(p => {
      const cat = p.category || 'Unknown';
      breakdown[cat] = (breakdown[cat] || 0) + 1;
    });
    console.log('📊 Category breakdown:', breakdown);
    
  } catch (error) {
    console.warn("⚠️ Failed to load products from JSON, using fallback data");
    
    // Fallback to generated products with proper categories (200 each)
    const now = Date.now();
    const categories = ['Breads', 'Cakes', 'Donuts', 'Pastries', 'Sandwich'];
    const items: Product[] = [];
    
    // Generate exactly 200 items per category
    categories.forEach(category => {
      for (let i = 1; i <= 200; i++) {
        const categoryPrefix = category.toLowerCase().slice(0, -1);
        items.push({
          id: `${categoryPrefix}-${String(i).padStart(3, '0')}`,
          name: `${category.slice(0, -1)} ${i}`,
          price: +(Math.random() * 50 + 10).toFixed(2),
          categoryId: category.toLowerCase(),
          searchTokens: [
            category.toLowerCase(), 
            categoryPrefix, 
            String(i),
            `${category.slice(0, -1).toLowerCase()} ${i}`
          ],
          updatedAt: now,
          available: true,
          category: category,
          description: `Delicious ${category.toLowerCase().slice(0, -1)} ${i}`
        });
      }
    });
    await db.products.bulkAdd(items);
    console.log(`✅ Seeded ${items.length} fallback products with proper categories`);
  }
}

export async function initializeDatabase() {
  try {
    // Open database to trigger migrations
    await db.open();
    // Database initialized successfully
  } catch (error) {
    // Database initialization failed - error handled by caller
    throw error;
  }
}

export async function clearCRDTEntities() {
  try {
    await db.crdt_entities.clear();
    // CRDT entities cleared
  } catch (error) {
    // Failed to clear CRDT entities - error handled by caller
    throw error;
  }
}

export async function getCRDTStats() {
  try {
    const total = await db.crdt_entities.count();
    const allEntities = await db.crdt_entities.toArray();
    
    const byType = allEntities.reduce((acc, entity) => {
      acc[entity.type] = (acc[entity.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const byStatus = allEntities.reduce((acc, entity) => {
      acc[entity.status] = (acc[entity.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return {
      total,
      byType,
      byStatus
    };
  } catch (error) {
    // Failed to get CRDT stats - error handled by caller
    throw error;
  }
}
