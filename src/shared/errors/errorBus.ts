import { signal } from "@preact/signals";

import { ErrorLogger } from "@/infra/logging/ErrorLogger";
import { fromUnknown, type AppError } from "./AppError";

export const errorQueue = signal<AppError[]>([]);
export function pushError(err: AppError) {
  errorQueue.value = [...errorQueue.value, err];
  ErrorLogger.log(err).catch(() => {}); // best-effort
}
export function clearFirstError() {
  const [, ...rest] = errorQueue.value;
  errorQueue.value = rest;
}

export function reportError(e: unknown, where?: string, meta?: Record<string,unknown>) {
  const err = fromUnknown(e, where);
  if (meta) err.meta = { ...(err.meta || {}), ...meta };
  pushError(err);
}
