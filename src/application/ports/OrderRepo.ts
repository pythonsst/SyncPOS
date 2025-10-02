import type { Order } from "@/domain/entities/Order";

export interface OrderRepo {
  put(order: Order): Promise<void>;
  get(id: string): Promise<Order | undefined>;
  list(limit?: number): Promise<Order[]>;
  updateStatus(id: string, status: Order["status"], updatedAt: number): Promise<void>;
}
