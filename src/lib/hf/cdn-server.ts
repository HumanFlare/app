import { createHmac, timingSafeEqual } from "crypto";
import { derive, opaque } from "./crypto";

/** IPs que o CDN nunca pode alcançar (loopback, redes privadas, link-local, metadados de nuvem). */
export function isPrivateIp(ip: string): boolean {
  if (ip.includes(":")) { const l = ip.toLowerCase(); return l === "::1" || l === "::" || /^f[cd]/.test(l) || /^fe[89ab]/.test(l) || l.startsWith("::ffff:"); }
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = p;
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}
type Lookup = (h: string) => Promise<{ address: string }[]>;
export async function assertPublicHost(host: string): Promise<void> {
  const look: Lookup = (globalThis as { __hf_lookup?: Lookup }).__hf_lookup ?? ((h) => import("dns").then((d) => d.promises.lookup(h, { all: true })));
  const addrs = await look(host);
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) throw new Error("origem_privada");
}

const key = (zone: string) => derive(`cdn:${zone}`);
export const signPath = (zone: string, path: string, exp: number, epoch: number): string => createHmac("sha256", key(zone)).update(`${zone}\n${path}\n${exp}\n${epoch}`).digest("base64url");
export function verifySig(zone: string, path: string, exp: number, epoch: number, sig: string): boolean {
  const a = Buffer.from(signPath(zone, path, exp, epoch)), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}
export const zoneTag = (zone: string) => `hf-${zone}`;
export const pathTag = (zone: string, path: string) => `hf-${zone}-${opaque(path).slice(0, 16)}`;

/** Marca tags como obsoletas na CDN da Vercel (API oficial). Em plano gratuito pode não estar disponível. */
export async function purgeTags(tags: string[]): Promise<{ ok: boolean; note: string }> {
  const t = process.env.VERCEL_API_TOKEN, p = process.env.VERCEL_PROJECT_ID, team = process.env.VERCEL_TEAM_ID;
  if (!t || !p) return { ok: false, note: "Defina VERCEL_API_TOKEN e VERCEL_PROJECT_ID no servidor para limpar o cache pela API. Alternativa imediata: acrescente ?v=<número> à URL do arquivo." };
  const q = new URLSearchParams({ projectIdOrName: p, ...(team ? { teamId: team } : {}) });
  const r = await fetch(`https://api.vercel.com/v1/edge-cache/invalidate-by-tags?${q}`, { method: "POST", headers: { authorization: `Bearer ${t}`, "content-type": "application/json" }, body: JSON.stringify({ tags, target: "production" }) });
  return r.ok ? { ok: true, note: "Cache marcado como obsoleto: a próxima requisição revalida em segundo plano." } : { ok: false, note: `A API da Vercel respondeu ${r.status}. A limpeza por tag pode não estar disponível no seu plano; use ?v=<número> na URL.` };
}
