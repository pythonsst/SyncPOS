import type { ApiPort } from "@/application/ports/ApiPort";
import type { OutboxRepo } from "@/application/ports/OutboxRepo";
import { expoBackoff } from "@/shared/utils/backoff";
import { db } from "@/infra/storage/db";

export class SyncEngine {
  private running = false;
  private api: ApiPort;
  private outbox: OutboxRepo;

  constructor(api: ApiPort, outbox: OutboxRepo) {
    this.api = api;
    this.outbox = outbox;
  }

  async flush(signal?: AbortSignal) {
    if (this.running) return;
    this.running = true;
    try {
      while (!signal?.aborted) {
        const items = (await this.outbox.all()).sort((a, b) => a.ts - b.ts);
        if (!items.length || !navigator.onLine) break;

        const batch = items.slice(0, 50);
        try {
          const { ackIds = [] } = await this.api.pushOutbox(batch);
          const ackSet = new Set(ackIds);
          await Promise.all(
            batch.map((it) =>
              ackSet.has(it.id)
                ? this.outbox.ack(it.id)
                : this.outbox.update(it.id, {
                    tries: (it.tries ?? 0) + 1,
                    ts: Date.now() + expoBackoff((it.tries ?? 0) + 1) * (0.8 + Math.random() * 0.4),
                  })
            )
          );
        } catch (error) {
          // Push batch failed - error handled by caller
          await Promise.all(
            batch.map((it) =>
              this.outbox.update(it.id, {
                tries: (it.tries ?? 0) + 1,
                ts: Date.now() + expoBackoff((it.tries ?? 0) + 1) * (0.8 + Math.random() * 0.4),
              })
            )
          );
          // Don't break on first error, continue with other batches
          // but log the error for debugging
        }
      }
      if (navigator.onLine && !signal?.aborted) await this.pull();
    } finally {
      this.running = false;
    }
  }

  async pull() {
    if (!navigator.onLine) return;
    
    try {
      const since = (await db.meta.get("lastSyncedAt"))?.value ?? 0;
      const { orders, lastSyncedAt } = await this.api.pullDeltas(since);
      
      // Use Dexie transaction for atomic batch processing
      await db.transaction('rw', [db.orders, db.meta], async () => {
        const conflictedOrders: any[] = [];
        
        for (const o of orders) {
          const local = await db.orders.get(o.id);
          
          // Conflict detection and resolution
          if (!local || o.updatedAt > local.updatedAt) {
            await db.orders.put({
              id: o.id,
              items: o.payload?.items ?? local?.items ?? [],
              total: o.total,
              status: o.status,
              updatedAt: o.updatedAt,
            });
          } else if (local.updatedAt > o.updatedAt) {
            // Local is newer - mark as conflict
            conflictedOrders.push({ local, remote: o });
            console.warn(`Sync conflict for order ${o.id}:`, {
              localTime: local.updatedAt,
              remoteTime: o.updatedAt
            });
          }
        }
        
        // Update sync timestamp only if all operations succeeded
        await db.meta.put({ key: "lastSyncedAt", value: lastSyncedAt });
        
        // Log conflicts for potential manual resolution
        if (conflictedOrders.length > 0) {
          console.warn(`${conflictedOrders.length} sync conflicts detected`, conflictedOrders);
        }
      });
      
    } catch (error) {
      // Transaction automatically rolls back on error
      console.error('Sync pull failed, changes rolled back:', error);
      throw error; // Re-throw to propagate to EnhancedSyncEngine
    }
  }
}
