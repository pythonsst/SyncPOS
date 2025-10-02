import type { OrderRepo } from "@/application/ports/OrderRepo";
import type { OutboxRepo, OutboxItem } from "@/application/ports/OutboxRepo";
import type { ClockPort } from "@/application/ports/ClockPort";
import type { Order } from "@/domain/entities/Order";

export class PlaceOrder {
  private orders: OrderRepo;
  private outbox: OutboxRepo;
  private clock: ClockPort;

  constructor(orders: OrderRepo, outbox: OutboxRepo, clock: ClockPort) {
    this.orders = orders;
    this.outbox = outbox;
    this.clock = clock;
  }

  async exec(order: Order): Promise<void> {
    const updatedAt = this.clock.now();
    const withTs: Order = { ...order, updatedAt };
    await this.orders.put(withTs);

    const item: OutboxItem = {
      id: crypto.randomUUID(),     // string
      entity: "orders",
      op: "put",
      payload: withTs,
      ts: Date.now(),
      tries: 0,
    };
    await this.outbox.add(item);
  }
}
