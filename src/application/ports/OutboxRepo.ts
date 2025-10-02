export type OutboxOp = "put" | "patch" | "delete";

export interface OutboxItem {
  id: string;                // uuid
  entity: "orders" | "products" | string;
  key?: string;              // primary key for patch/delete
  op: OutboxOp;
  payload?: any;             // payload for put/patch
  ts: number;                // next eligible time (for backoff)
  tries: number;             // retry count
}

export interface OutboxRepo {
  add(item: OutboxItem): Promise<void>;
  all(): Promise<OutboxItem[]>;
  ack(id: string): Promise<void>;
  update(id: string, patch: Partial<OutboxItem>): Promise<void>;
}
