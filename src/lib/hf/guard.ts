import { opaque } from "./crypto";
import { kv } from "./store";

/** Limite por janela, durável no banco. O IP vira hash antes de ser guardado. Falha aberta se o banco oscilar. */
export async function rateLimit(id: string, max = 20, windowMs = 60_000): Promise<boolean> {
  try { return (await kv.hit(opaque(`rl:${id}`), Math.floor(Date.now() / windowMs))) <= max; } catch { return true; }
}
/** Token de uso único (anti-replay). Falha fechada: se o banco falhar, o token não vale. */
export const consume = (jti: string): Promise<boolean> => kv.consume(jti).catch(() => false);
export const ip = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
