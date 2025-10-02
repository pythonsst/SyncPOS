import type { Order, OrderStatus } from "../entities/Order";
const NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending: ["preparing"],
  preparing: ["ready"],
  ready: ["completed"],
  completed: []
};
export const canTransition = (from: OrderStatus, to: OrderStatus) => NEXT[from].includes(to);
export const transition = (o: Order, to: OrderStatus, now:number): Order => {
  if (!canTransition(o.status, to)) throw new Error(`Illegal transition ${o.status}→${to}`);
  return { ...o, status: to, updatedAt: now };
};
