import type { OrderRepo } from "@/application/ports/OrderRepo";
import type { Order } from "@/domain/entities/Order";
import { db } from "@/infra/storage/db";

export const DexieOrderRepo: OrderRepo = {
  async put(o: Order): Promise<void> {
    await db.orders.put(o);
  },
  async get(id: string) {
    return db.orders.get(id);
  },
  async list(limit = 50) {
    return db.orders.orderBy("updatedAt").reverse().limit(limit).toArray();
  },
  async updateStatus(id, status, updatedAt): Promise<void> {
    await db.orders.update(id, { status, updatedAt });
  },
};
