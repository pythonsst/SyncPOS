export type AppErrorKind =
  | "NetworkError"
  | "SyncError"
  | "StorageError"
  | "PrintError"
  | "ValidationError"
  | "UnknownError";

export type AppError = {
  kind: AppErrorKind;
  message: string;
  cause?: unknown;
  where?: string;   // file/feature hint
  meta?: Record<string, unknown>;
  ts: number;
};

export const makeError = (
  kind: AppErrorKind,
  message: string,
  init: Partial<AppError> = {}
): AppError => ({ kind, message, ts: Date.now(), ...init });

export function fromUnknown(e: unknown, where?: string): AppError {
  if (e && typeof e === "object" && "kind" in e) return e as AppError;
  const msg = e instanceof Error ? e.message : String(e);
  return makeError("UnknownError", msg, { cause: e, where });
}
