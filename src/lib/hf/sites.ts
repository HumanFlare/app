import { kv } from "./store";
import { DEFAULT_PRESET, type Preset } from "./preset";
import type { Level } from "./score";
import type { Shield } from "./shield";
import type { Cdn } from "./cdn-config";
import type { Waf } from "./waf";

export type Site = { key: string; uid: string; name: string; secretHash: string; origins: string[]; preset: Preset; created: number; level?: Level; shield?: Shield; cdn?: Cdn; waf?: Waf; domains?: { host: string; ok: boolean }[]; login?: { on: boolean; redirect: string; gid?: string; gsec?: string } };
export const INTERNAL = "pk_internal"; // usado pelo próprio login do Humanflare

export async function getSite(key: unknown): Promise<Site | null> {
  if (typeof key !== "string" || !/^pk_\w{3,40}$/.test(key)) return null;
  if (key === INTERNAL) return { key, uid: "", name: "Humanflare", secretHash: "", origins: [], preset: DEFAULT_PRESET, created: 0 };
  return kv.get<Site>(`site:${key}`);
}
export const originOk = (s: Site, o: string | null) => !!o && s.origins.includes(o);

export const day = (d = new Date()) => d.toISOString().slice(0, 10);
export type Field = "pass" | "image" | "block" | "solved" | "login" | "cdn" | "cdnerr" | "waf";
const FIELDS: Field[] = ["pass", "image", "block", "solved", "login", "cdn", "cdnerr", "waf"];
export const track = async (site: string, f: Field) => { try { await kv.incr(`st:${site}:${day()}:${f}`); } catch { /* estatística nunca derruba a verificação */ } };

export async function stats(key: string, n = 30) {
  const days = Array.from({ length: n }, (_, i) => day(new Date(Date.now() - (n - 1 - i) * 864e5)));
  const vals = await kv.mget(days.flatMap((d) => FIELDS.map((f) => `st:${key}:${d}:${f}`)));
  const w = FIELDS.length;
  return days.map((d, i) => Object.fromEntries([["day", d], ...FIELDS.map((f, j) => [f, vals[i * w + j] ?? 0])]) as { day: string } & Record<Field, number>);
}
