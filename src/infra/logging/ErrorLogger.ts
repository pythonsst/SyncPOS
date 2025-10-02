import { db } from "@/infra/storage/db";
import type { AppError } from "@/shared/errors/AppError";

const MAX = 1000;

export const ErrorLogger = {
  async log(err: AppError) {
    await db.error_logs.put({
      id: crypto.randomUUID(),
      kind: err.kind,
      message: err.message,
      where: err.where,
      ts: err.ts,
    });
    const n = await db.error_logs.count();
    if (n > MAX) {
      const old = await db.error_logs.orderBy("ts").limit(n - MAX).primaryKeys();
      if (old.length) await db.error_logs.bulkDelete(old as string[]);
    }
  },
};
