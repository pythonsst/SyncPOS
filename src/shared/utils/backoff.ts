export const expoBackoff = (attempt: number, base = 250, max = 60_000) =>
  Math.min(max, Math.pow(2, attempt) * base);
