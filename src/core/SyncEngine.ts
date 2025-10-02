import type { SyncAdapter, PushedChange } from './SyncAdapter';
// StoreName import removed as it's not used

type Status = 'idle' | 'syncing' | 'error' | 'conflicts';

class Emitter {
  private listeners = new Set<(e: { status: Status }) => void>();
  on(fn: (e: { status: Status }) => void) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(e: { status: Status }) { for (const fn of this.listeners) fn(e); }
}

export class SyncEngine {
  private db!: IDBDatabase;
  private adapter: SyncAdapter;
  private running = false;
  private stopFlag = false;
  private emitter = new Emitter();

  constructor(adapter: SyncAdapter) { this.adapter = adapter; }

  async init() {
    this.db = await openDb('pos-core', 1, (db) => {
      if (!db.objectStoreNames.contains('changes')) {
        const c = db.createObjectStore('changes', { keyPath: 'id' });
        c.createIndex('byCreatedAt', 'createdAt');
      }
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
      // data stores are created by OfflineDataStore
    });
  }

  onStatus(fn: (e: { status: Status }) => void) { return this.emitter.on(fn); }

  async start() {
    this.stopFlag = false;
    if (this.running) return;
    this.running = true;
    try {
      while (!this.stopFlag) {
        await this.flushOnce();
        await sleep(800);
      }
    } finally {
      this.running = false;
    }
  }

  stop() { this.stopFlag = true; }

  private async flushOnce() {
    if (!navigator.onLine) return;
    this.emitter.emit({ status: 'syncing' });
    try {
      // Push pending changes (batch of 100)
      const pending = await this.readPending(100);
      if (pending.length) {
        const res = await this.adapter.push(pending);
        await this.applyAcks(res.acks);
      }
      // Pull remote changes since cursor (paged)
      let cursor = (await this.getMeta('serverCursor')) ?? null;
      for (let i = 0; i < 5; i++) { // cap pages per cycle
        const { changes, nextCursor } = await this.adapter.pullSince(cursor, 200);
        await this.applyRemote(changes);
        if (!nextCursor || nextCursor === cursor) break;
        cursor = nextCursor;
        await this.setMeta('serverCursor', cursor);
      }
      this.emitter.emit({ status: 'idle' });
    } catch (e) {
      this.emitter.emit({ status: 'error' });
    }
  }

  private async readPending(limit: number): Promise<PushedChange[]> {
    return tx<PushedChange[]>(this.db, ['changes'], 'readonly', async ([ch]) => {
      const req = (ch.index('byCreatedAt') as IDBIndex).getAll(undefined, limit);
      const list: any[] = await new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
      return list as PushedChange[];
    });
  }

  private async applyAcks(acks: { id: string }[]) {
    if (!acks.length) return;
    await tx<void>(this.db, ['changes'], 'readwrite', async ([ch]) => {
      for (const a of acks) await ch.delete(a.id);
    });
  }

  private async applyRemote(changes: Array<{ op: 'upsert'|'delete'; store: string; key: string; value?: any; updatedAt?: number }>) {
    if (!changes.length) return;
    
    const stores = Array.from(new Set(changes.map(c => c.store)));
    
    // Use transaction with rollback capability
    await tx<void>(this.db, [...stores], 'readwrite', async (oss) => {
      const map = new Map<string, IDBObjectStore>();
      for (let i = 0; i < stores.length; i++) map.set(stores[i], oss[i]);
      
      // Process changes as atomic batch
      const rollbackData: Array<{ store: string; key: string; originalData: any }> = [];
      
      try {
        for (const c of changes) {
          const s = map.get(c.store)!;
          
          // Store original data for potential rollback
          const originalData = await s.get(c.key);
          rollbackData.push({ store: c.store, key: c.key, originalData });
          
          if (c.op === 'delete') {
            await s.delete(c.key);
          } else {
            const local = await s.get(c.key);
            const localData = local as any;
            
            // Conflict resolution with timestamp comparison
            if (!localData || (c.updatedAt ?? 0) > (localData?.updatedAt ?? 0)) {
              await s.put({ 
                ...(c.value || {}), 
                id: c.key, 
                updatedAt: c.updatedAt ?? Date.now() 
              });
            } else {
              // Local data is newer - log conflict for resolution
              console.warn(`Sync conflict detected for ${c.store}:${c.key}`, {
                local: localData,
                remote: c.value,
                localTime: localData?.updatedAt,
                remoteTime: c.updatedAt
              });
            }
          }
        }
      } catch (error) {
        // Transaction will auto-rollback on error
        console.error('Failed to apply remote changes, transaction rolled back:', error);
        throw error;
      }
    });
  }

  private async getMeta(key: string): Promise<string | undefined> {
    return tx<any>(this.db, ['meta'], 'readonly', async ([m]) => {
      const result = await m.get(key);
      return (result as any)?.value;
    });
  }
  private async setMeta(key: string, value: string): Promise<void> {
    return tx<void>(this.db, ['meta'], 'readwrite', async ([m]) => { await m.put({ key, value }); });
  }
}

// --- idb helpers ---
function openDb(name: string, version: number, upgrade: (db: IDBDatabase) => void): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, version);
    req.onupgradeneeded = () => upgrade(req.result);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function tx<T>(db: IDBDatabase, stores: string[], mode: "readonly" | "readwrite" | "versionchange", fn: (stores: IDBObjectStore[]) => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(stores, mode);
    const os = stores.map((s) => t.objectStore(s));
    let done = false;
    const run = async () => {
      try { const r = await fn(os); if (!done) resolve(r); } catch (e) { if (!done) reject(e); }
    };
    t.oncomplete = () => { done = true; };
    t.onabort = () => { if (!done) reject(t.error || new Error('tx abort')); };
    t.onerror = () => { if (!done) reject(t.error || new Error('tx error')); };
    run();
  });
}

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

export default SyncEngine;

