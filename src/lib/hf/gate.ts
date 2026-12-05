import { createHash, createHmac, randomBytes, randomUUID } from "crypto";
import { seal } from "./crypto";
import { logEvent } from "./events";
import { ip } from "./guard";
import { track } from "./sites";

export const ray = () => randomBytes(8).toString("hex");
export const bindOf = (ua: string) => createHash("sha256").update(ua).digest("hex").slice(0, 16);
export const country = (req: Request) => (req.headers.get("x-vercel-ip-country") ?? req.headers.get("cf-ipcountry") ?? "").toUpperCase();
export const withCode = (ret: string, code: string) => { const u = new URL(ret); u.searchParams.set("hf_code", code); return u.toString(); };
/** O endereço de retorno precisa ser de um domínio autorizado do site (evita redirecionamento aberto). */
export function safeRet(origins: string[], raw: unknown): URL | null {
  try { const u = new URL(String(raw)); if (!origins.includes(u.origin)) return null; u.searchParams.delete("hf_code"); return u; } catch { return null; }
}
export const shieldCode = (site: string, rid: string, risk: number, bind: string) => seal({ kind: "shield", site, jti: randomUUID(), rid, r: Math.round(risk * 100) / 100, b: bind }, 120);

/** Credencial (JWT HS256) assinada com a chave secreta do cliente: ele valida sozinho, sem chamar o Humanflare a cada acesso. */
export function clearanceJwt(secret: string, claims: { sub: string; rid: string; r: number; b: string }, ttl: number): string {
  const now = Math.floor(Date.now() / 1000), enc = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const head = `${enc({ alg: "HS256", typ: "JWT" })}.${enc({ iss: "humanflare", ...claims, iat: now, exp: now + ttl })}`;
  return `${head}.${createHmac("sha256", secret).update(head).digest("base64url")}`;
}

export const wafEvent = (req: Request, site: string, o: { path: string; act: "pass" | "block"; why: string[]; ip?: string; ua?: string }) =>
  Promise.all([track(site, "waf"), logEvent(site, { ray: ray(), act: o.act, why: o.why, cc: country(req), path: o.path, ip: o.ip || ip(req), ua: o.ua ?? req.headers.get("user-agent") ?? "" })]);
