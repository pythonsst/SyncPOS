export type Ok<T> = { ok: true; value: T };
export type Err<E = unknown> = { ok: false; error: E };
export type Result<T, E = unknown> = Ok<T> | Err<E>;
export const ok = <T>(value:T): Ok<T> => ({ ok:true, value });
export const err = <E>(error:E): Err<E> => ({ ok:false, error });

export async function toResult<T>(p: Promise<T>): Promise<Result<T, unknown>> {
  try { return ok(await p); } catch (e) { return err(e); }
}
