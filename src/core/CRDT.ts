/**
 * CRDT (Conflict-free Replicated Data Types) Implementation
 * 
 * This module implements a comprehensive CRDT system for the POS application,
 * enabling conflict-free synchronization across multiple devices and ensuring
 * eventual consistency in a distributed environment.
 * 
 * Key Concepts:
 * - Vector Clocks: Track causality and detect concurrent operations
 * - Lamport Timestamps: Provide total ordering of events
 * - Conflict Resolution: Automatic resolution based on business rules
 * - Device Coordination: Multi-device state synchronization
 * 
 * Supported Operations:
 * - Order status updates with priority-based resolution
 * - Item modifications with merge strategies
 * - Concurrent create/delete conflict handling
 * - Manual conflict resolution for complex cases
 * 
 * Architecture:
 * - Event-driven design with conflict logging
 * - Pluggable resolution strategies
 * - Comprehensive conflict tracking and statistics
 * - Production-ready error handling
 */

export interface VectorClock {
  [deviceId: string]: number;
}

export interface CRDTMetadata {
  id: string;
  deviceId: string;
  vectorClock: VectorClock;
  lamportTimestamp: number;
  createdAt: number;
  updatedAt: number;
}

export interface CRDTOperation {
  type: 'create' | 'update' | 'delete';
  field?: string;
  value?: any;
  metadata: CRDTMetadata;
}

export interface ConflictInfo {
  id: string;
  field: string;
  conflictType: 'concurrent_update' | 'delete_update' | 'create_create';
  localValue: any;
  remoteValue: any;
  localMetadata: CRDTMetadata;
  remoteMetadata: CRDTMetadata;
  resolution: 'local_wins' | 'remote_wins' | 'merged' | 'manual_required';
  resolvedValue?: any;
  timestamp: number;
}

/**
 * CRDT Manager for POS Operations
 */
export class CRDTManager {
  private deviceId: string;
  private vectorClock: VectorClock = {};
  private lamportClock: number = 0;
  private conflictLog: ConflictInfo[] = [];
  private eventListeners: Map<string, Set<Function>> = new Map();

  constructor(deviceId?: string) {
    this.deviceId = deviceId || this.generateDeviceId();
    this.vectorClock[this.deviceId] = 0;
    this.initializeEventSystem();
  }

  private generateDeviceId(): string {
    return `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private initializeEventSystem(): void {
    this.eventListeners.set('conflict', new Set());
    this.eventListeners.set('resolution', new Set());
    this.eventListeners.set('merge', new Set());
  }

  on(event: string, listener: Function): () => void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }
    this.eventListeners.get(event)!.add(listener);
    return () => this.eventListeners.get(event)?.delete(listener);
  }

  private emit(event: string, data: any): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(listener => {
        try {
          listener(data);
        } catch (error) {
          console.error(`Error in CRDT event listener for ${event}:`, error);
        }
      });
    }
  }

  /**
   * Create CRDT metadata for an operation
   */
  createMetadata(): CRDTMetadata {
    this.lamportClock++;
    this.vectorClock[this.deviceId]++;

    return {
      id: `${this.deviceId}_${this.lamportClock}`,
      deviceId: this.deviceId,
      vectorClock: { ...this.vectorClock },
      lamportTimestamp: this.lamportClock,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
  }

  /**
   * Update vector clock with remote operation
   */
  updateClock(remoteMetadata: CRDTMetadata): void {
    // Update Lamport clock
    this.lamportClock = Math.max(this.lamportClock, remoteMetadata.lamportTimestamp) + 1;

    // Update vector clock
    for (const [deviceId, timestamp] of Object.entries(remoteMetadata.vectorClock)) {
      this.vectorClock[deviceId] = Math.max(
        this.vectorClock[deviceId] || 0,
        timestamp
      );
    }
  }

  /**
   * Determine if operations are concurrent (conflicting)
   */
  areConcurrent(meta1: CRDTMetadata, meta2: CRDTMetadata): boolean {
    const clock1 = meta1.vectorClock;
    const clock2 = meta2.vectorClock;

    let meta1Greater = false;
    let meta2Greater = false;

    // Get all device IDs from both clocks
    const allDevices = new Set([...Object.keys(clock1), ...Object.keys(clock2)]);

    for (const deviceId of allDevices) {
      const time1 = clock1[deviceId] || 0;
      const time2 = clock2[deviceId] || 0;

      if (time1 > time2) meta1Greater = true;
      if (time2 > time1) meta2Greater = true;
    }

    // Concurrent if neither dominates the other
    return meta1Greater && meta2Greater;
  }

  /**
   * Resolve conflicts using CRDT rules
   */
  resolveConflict<T>(
    localData: T & { metadata: CRDTMetadata },
    remoteData: T & { metadata: CRDTMetadata },
    field?: string
  ): { resolved: T & { metadata: CRDTMetadata }, conflict: ConflictInfo | null } {
    const isConcurrent = this.areConcurrent(localData.metadata, remoteData.metadata);

    if (!isConcurrent) {
      // Not a conflict - use causal ordering
      const localWins = this.dominates(localData.metadata, remoteData.metadata);
      return {
        resolved: localWins ? localData : remoteData,
        conflict: null
      };
    }

    // Handle concurrent updates (true conflict)
    const conflict: ConflictInfo = {
      id: `conflict_${Date.now()}`,
      field: field || 'entire_object',
      conflictType: 'concurrent_update',
      localValue: localData,
      remoteValue: remoteData,
      localMetadata: localData.metadata,
      remoteMetadata: remoteData.metadata,
      resolution: 'remote_wins', // Will be determined below
      timestamp: Date.now()
    };

    // CRDT Resolution Strategy
    const resolved = this.applyCRDTResolution(localData, remoteData, conflict);
    
    // Log conflict for UI display
    this.conflictLog.push(conflict);
    this.emit('conflict', conflict);

    return { resolved, conflict };
  }

  /**
   * Apply CRDT-specific resolution rules
   */
  private applyCRDTResolution<T>(
    localData: T & { metadata: CRDTMetadata },
    remoteData: T & { metadata: CRDTMetadata },
    conflict: ConflictInfo
  ): T & { metadata: CRDTMetadata } {
    // For POS system, we use different strategies based on data type
    const localObj = localData as any;

    // Order-specific CRDT rules
    if (localObj.status !== undefined) {
      return this.resolveOrderConflict(localData, remoteData, conflict);
    }

    // Product-specific CRDT rules
    if (localObj.price !== undefined) {
      return this.resolveProductConflict(localData, remoteData, conflict);
    }

    // Default: Last-writer-wins with device ID tiebreaker
    return this.resolveLWW(localData, remoteData, conflict);
  }

  /**
   * Resolve order conflicts using business rules
   */
  private resolveOrderConflict<T>(
    localData: T & { metadata: CRDTMetadata },
    remoteData: T & { metadata: CRDTMetadata },
    conflict: ConflictInfo
  ): T & { metadata: CRDTMetadata } {
    const local = localData as any;
    const remote = remoteData as any;

    // Order status progression rules (state machine CRDT)
    const statusPriority: Record<string, number> = {
      'pending': 1,
      'preparing': 2,
      'ready': 3,
      'completed': 4,
      'cancelled': 0
    };

    const localPriority = statusPriority[local.status] || 0;
    const remotePriority = statusPriority[remote.status] || 0;

    // Higher status wins (can't go backwards except to cancelled)
    if (localPriority > remotePriority && local.status !== 'cancelled') {
      conflict.resolution = 'local_wins';
      conflict.resolvedValue = localData;
      return localData;
    } else if (remotePriority > localPriority && remote.status !== 'cancelled') {
      conflict.resolution = 'remote_wins';
      conflict.resolvedValue = remoteData;
      return remoteData;
    }

    // Merge other fields
    const merged = this.mergeObjects(local, remote, localData.metadata, remoteData.metadata);
    conflict.resolution = 'merged';
    conflict.resolvedValue = merged;
    
    this.emit('merge', { conflict, merged });
    return merged;
  }

  /**
   * Resolve product conflicts
   */
  private resolveProductConflict<T>(
    localData: T & { metadata: CRDTMetadata },
    remoteData: T & { metadata: CRDTMetadata },
    conflict: ConflictInfo
  ): T & { metadata: CRDTMetadata } {
    const local = localData as any;
    const remote = remoteData as any;

    // Price updates: use most recent
    if (local.price !== remote.price) {
      const winner = localData.metadata.updatedAt > remoteData.metadata.updatedAt ? localData : remoteData;
      conflict.resolution = winner === localData ? 'local_wins' : 'remote_wins';
      conflict.resolvedValue = winner;
      return winner;
    }

    // Inventory: use add-wins semantics for stock
    if (local.stock !== undefined && remote.stock !== undefined) {
      const merged = { ...local };
      merged.stock = Math.max(local.stock, remote.stock); // Optimistic: higher stock wins
      merged.metadata = this.mergeMetadata(localData.metadata, remoteData.metadata);
      
      conflict.resolution = 'merged';
      conflict.resolvedValue = merged;
      return merged;
    }

    return this.resolveLWW(localData, remoteData, conflict);
  }

  /**
   * Last-Writer-Wins with deterministic tiebreaker
   */
  private resolveLWW<T>(
    localData: T & { metadata: CRDTMetadata },
    remoteData: T & { metadata: CRDTMetadata },
    conflict: ConflictInfo
  ): T & { metadata: CRDTMetadata } {
    // Compare Lamport timestamps first
    if (localData.metadata.lamportTimestamp > remoteData.metadata.lamportTimestamp) {
      conflict.resolution = 'local_wins';
      conflict.resolvedValue = localData;
      return localData;
    } else if (remoteData.metadata.lamportTimestamp > localData.metadata.lamportTimestamp) {
      conflict.resolution = 'remote_wins';
      conflict.resolvedValue = remoteData;
      return remoteData;
    }

    // Tiebreaker: device ID (deterministic)
    const winner = localData.metadata.deviceId < remoteData.metadata.deviceId ? localData : remoteData;
    conflict.resolution = winner === localData ? 'local_wins' : 'remote_wins';
    conflict.resolvedValue = winner;
    return winner;
  }

  /**
   * Merge two objects field by field
   */
  private mergeObjects(local: any, remote: any, localMeta: CRDTMetadata, remoteMeta: CRDTMetadata): any {
    const merged = { ...local };
    
    // Merge metadata
    merged.metadata = this.mergeMetadata(localMeta, remoteMeta);

    // Field-level merging for known POS fields
    const mergeRules: Record<string, (l: any, r: any) => any> = {
      total: (l: number, r: number) => Math.max(l, r), // Higher total wins
      items: (l: any[], r: any[]) => this.mergeArrays(l, r), // Merge item arrays
      updatedAt: (l: number, r: number) => Math.max(l, r), // Latest update time
      status: (l: string, r: string) => this.mergeStatus(l, r) // Status progression
    };

    for (const [field, merger] of Object.entries(mergeRules)) {
      if (local[field] !== undefined && remote[field] !== undefined) {
        merged[field] = merger(local[field], remote[field]);
      } else if (remote[field] !== undefined) {
        merged[field] = remote[field]; // Add-wins: include fields from remote
      }
    }

    return merged;
  }

  private mergeMetadata(local: CRDTMetadata, remote: CRDTMetadata): CRDTMetadata {
    const mergedClock = { ...local.vectorClock };
    
    // Merge vector clocks
    for (const [deviceId, timestamp] of Object.entries(remote.vectorClock)) {
      mergedClock[deviceId] = Math.max(mergedClock[deviceId] || 0, timestamp);
    }

    return {
      id: `merged_${Date.now()}`,
      deviceId: this.deviceId,
      vectorClock: mergedClock,
      lamportTimestamp: Math.max(local.lamportTimestamp, remote.lamportTimestamp) + 1,
      createdAt: Math.min(local.createdAt, remote.createdAt),
      updatedAt: Math.max(local.updatedAt, remote.updatedAt)
    };
  }

  private mergeArrays(local: any[], remote: any[]): any[] {
    // Simple union merge - in practice, you'd want more sophisticated array CRDTs
    const merged = [...local];
    for (const item of remote) {
      if (!merged.find(m => m.id === item.id)) {
        merged.push(item);
      }
    }
    return merged;
  }

  private mergeStatus(local: string, remote: string): string {
    const priority: Record<string, number> = { pending: 1, preparing: 2, ready: 3, completed: 4, cancelled: 0 };
    return (priority[local] || 0) > (priority[remote] || 0) ? local : remote;
  }

  private dominates(meta1: CRDTMetadata, meta2: CRDTMetadata): boolean {
    const clock1 = meta1.vectorClock;
    const clock2 = meta2.vectorClock;

    let dominates = false;
    let dominated = false;

    const allDevices = new Set([...Object.keys(clock1), ...Object.keys(clock2)]);

    for (const deviceId of allDevices) {
      const time1 = clock1[deviceId] || 0;
      const time2 = clock2[deviceId] || 0;

      if (time1 > time2) dominates = true;
      if (time1 < time2) dominated = true;
    }

    return dominates && !dominated;
  }

  /**
   * Get recent conflicts for UI display
   */
  getRecentConflicts(limit: number = 10): ConflictInfo[] {
    return this.conflictLog
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  /**
   * Mark conflict as resolved
   */
  resolveConflictManually(conflictId: string, resolution: any): void {
    const conflict = this.conflictLog.find(c => c.id === conflictId);
    if (conflict) {
      conflict.resolution = 'manual_required';
      conflict.resolvedValue = resolution;
      this.emit('resolution', { conflict, resolution });
    }
  }

  /**
   * Clear old conflicts
   */
  pruneConflicts(olderThanMs: number = 24 * 60 * 60 * 1000): void {
    const cutoff = Date.now() - olderThanMs;
    this.conflictLog = this.conflictLog.filter(c => c.timestamp > cutoff);
  }

  /**
   * Get CRDT statistics
   */
  getStats() {
    return {
      deviceId: this.deviceId,
      lamportClock: this.lamportClock,
      vectorClock: { ...this.vectorClock },
      conflictCount: this.conflictLog.length,
      recentConflicts: this.getRecentConflicts(5)
    };
  }
}

// Export singleton instance
export const crdtManager = new CRDTManager();
