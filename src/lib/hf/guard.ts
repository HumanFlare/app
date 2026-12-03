const hits = new Map<string, number[]>();
/** Limite simples em memória. Em produção serverless troque por Redis/Upstash. */
export function rateLimit(id: string, max = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const arr = (hits.get(id) ?? []).filter((t) => now - t < windowMs);
  arr.push(now); hits.set(id, arr);
  return arr.length <= max;
}
const used = new Map<string, number>();
/** Token de uso único (anti-replay). */
export function consume(jti: string): boolean {
  const now = Date.now();
  for (const [k, e] of used) if (e < now) used.delete(k);
  if (used.has(jti)) return false;
  used.set(jti, now + 120_000); return true;
}
export const ip = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
