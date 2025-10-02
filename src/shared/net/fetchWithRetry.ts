import { makeError } from "@/shared/errors/AppError";

export async function fetchWithRetry(
  url: string,
  init: RequestInit = {},
  { retries = 2, timeoutMs = 8000, factor = 2 }: { retries?: number; timeoutMs?: number; factor?: number } = {}
) {
  let attempt = 0;
  while (true) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), timeoutMs);
      const res = await fetch(url, { ...init, signal: ctrl.signal });
      clearTimeout(t);
      if (!res.ok) throw makeError("NetworkError", `HTTP ${res.status}`, { where: url });
      return res;
    } catch (e) {
      if (attempt++ >= retries) throw makeError("NetworkError", "Request failed", { cause: e, where: url });
      await new Promise(r => setTimeout(r, 300 * Math.pow(factor, attempt)));
    }
  }
}
