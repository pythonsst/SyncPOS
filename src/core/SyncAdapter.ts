export type PushedChange = {
  id: string; // clientChangeId
  op: 'upsert' | 'delete';
  store: 'menuItems'|'inventory'|'orders'|'orderItems'|'payments';
  key: string;
  delta?: any;
  lamportTs: number;
  deviceId: string;
  createdAt: number;
};

export type PushResult = {
  acks: { id: string; serverVersion?: string }[];
  conflicts?: Array<{ store: string; key: string; fields?: string[]; server: any; client: any }>;
  serverCursor?: string;
};

export type PullResult = {
  changes: Array<{ op: 'upsert'|'delete'; store: string; key: string; value?: any; serverVersion?: string; updatedAt?: number }>;
  nextCursor: string | null;
};

export interface SyncAdapter {
  push(batch: PushedChange[]): Promise<PushResult>;
  pullSince(cursor: string | null, pageSize?: number): Promise<PullResult>;
}

