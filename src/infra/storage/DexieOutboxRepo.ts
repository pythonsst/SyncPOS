import type { OutboxRepo, OutboxItem } from "@/application/ports/OutboxRepo";
import { db } from "@/infra/storage/db";

export const DexieOutboxRepo: OutboxRepo = {
  async add(item: OutboxItem): Promise<void> {
    await db.outbox.put(item);
  },
  async all() {
    return db.outbox.orderBy("ts").toArray();
  },
  async ack(id: string): Promise<void> {
    await db.outbox.delete(id);
  },
  async update(id: string, patch: Partial<OutboxItem>): Promise<void> {
    await db.outbox.update(id, patch);
  },
};
