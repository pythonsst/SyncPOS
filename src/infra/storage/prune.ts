import { db } from "@/infra/storage/db";

type PruneOptions = {
  maxMB?: number; // start pruning above this usage (soft)
  keepOrderDays?: number; // TTL for completed orders
  minRecentOrders?: number;
  maxOutboxAttempts?: number;
};

export async function runPruneRules(opts: PruneOptions = {}) {
  const {
    maxMB = 60,
    keepOrderDays = 60,
    minRecentOrders = 300,
    maxOutboxAttempts = 10,
  } = opts;

  // 1) If storage is tight, prune aggressively
  try {
    const est = await (navigator as any).storage?.estimate?.();
    const usageMB = est ? est.usage / (1024 * 1024) : 0;
    if (usageMB > maxMB) {
      await pruneCompletedOrders(keepOrderDays, minRecentOrders);
      await prunePrintJobs(7);
      await pruneOutbox(maxOutboxAttempts);
      await maybeTrimSearchTokens();
    }
  } catch {
    /* best-effort */
  }
}

async function pruneCompletedOrders(keepDays: number, minRecent: number) {
  const now = Date.now();
  const cutoff = now - keepDays * 86400000;
  // keep the newest "minRecent" orders no matter what
  const recent = await db.orders
    .orderBy("updatedAt")
    .reverse()
    .limit(minRecent)
    .primaryKeys();
  const recentSet = new Set(recent as string[]);
  const old = await db.orders
    .where("updatedAt")
    .below(cutoff)
    .and((o) => o.status === "completed" && !recentSet.has(o.id))
    .primaryKeys();
  if (old.length) await db.orders.bulkDelete(old as string[]);
}

async function prunePrintJobs(keepDays: number) {
  const cutoff = Date.now() - keepDays * 86400000;
  const old = await db.print_jobs
    .where("createdAt")
    .below(cutoff)
    .and((j) => j.status === "done" || j.status === "error") // ← use 'error'
    .primaryKeys();

  if (old.length) await db.print_jobs.bulkDelete(old as string[]);
}

async function pruneOutbox(maxAttempts: number) {
  const stale = await db.outbox.where("tries").above(maxAttempts).primaryKeys();
  if (stale.length) await db.outbox.bulkDelete(stale as string[]);
  // Remove any accidental dupes with same entity+key: keep newest by ts
  const items = await db.outbox.orderBy("ts").toArray();
  const seen = new Set<string>(),
    dupes: string[] = [];
  for (const it of items) {
    const key = `${it.entity}:${it.key || ""}:${it.op}`;
    if (seen.has(key)) dupes.push(it.id);
    else seen.add(key);
  }
  if (dupes.length) await db.outbox.bulkDelete(dupes);
}

async function maybeTrimSearchTokens() {
  // Strip heavy searchTokens for very old products (can rebuild later if needed)
  const cutoff = Date.now() - 180 * 86400000; // 6 months inactivity
  const candidates = await db.products
    .where("updatedAt")
    .below(cutoff)
    .limit(1000)
    .toArray();
  const patch = candidates.map((p) => ({ ...p, searchTokens: [] as string[] }));
  if (patch.length) await db.products.bulkPut(patch);
}
