import type { OrderRepo } from "@/application/ports/OrderRepo";
import type { OutboxRepo, OutboxItem } from "@/application/ports/OutboxRepo";
import type { ClockPort } from "@/application/ports/ClockPort";
import type { Order } from "@/domain/entities/Order";

export class UpdateOrderStatus {
  private orders: OrderRepo;
  private outbox: OutboxRepo;
  private clock: ClockPort;

  constructor(orders: OrderRepo, outbox: OutboxRepo, clock: ClockPort) {
    this.orders = orders;
    this.outbox = outbox;
    this.clock = clock;
  }

  async exec(id: string, to: Order["status"]): Promise<void> {
    const updatedAt = this.clock.now();
    await this.orders.updateStatus(id, to, updatedAt);

    const item: OutboxItem = {
      id: crypto.randomUUID(),
      entity: "orders",
      key: id,
      op: "patch",
      payload: { status: to, updatedAt },
      ts: Date.now(),
      tries: 0,
    };
    await this.outbox.add(item);
  }
}
