import { promises as fs } from "fs";
import path from "path";
import { hmacId, open, opaque, vault } from "./crypto";
import { isProd } from "./env";

const SB = process.env.SUPABASE_URL?.replace(/\/+$/, ""), SK = process.env.SUPABASE_SERVICE_ROLE_KEY;
const GH = process.env.GITHUB_DATA_REPO, GT = process.env.GITHUB_DATA_TOKEN, BR = process.env.GITHUB_DATA_BRANCH ?? "main";
const dir = path.join(process.cwd(), ".data");

export const dbMode: "supabase" | "local" | "off" = SB && SK ? "supabase" : isProd ? "off" : "local";
const need = () => { if (dbMode === "off") throw new Error("Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em produção"); };

async function rest(p: string, init: RequestInit = {}): Promise<unknown> {
  const r = await fetch(`${SB}/rest/v1/${p}`, { ...init, cache: "no-store", headers: { apikey: SK!, authorization: `Bearer ${SK}`, "content-type": "application/json", ...(init.headers as Record<string, string>) } });
  if (!r.ok) throw new Error(`Supabase ${r.status}`);
  return r.status === 204 ? null : r.json().catch(() => null);
}
const kvFile = path.join(dir, "kv.json");
const load = async (): Promise<Record<string, string>> => {
  try { return JSON.parse(await fs.readFile(kvFile, "utf8")); }
  catch (e) { if ((e as NodeJS.ErrnoException)?.code === "ENOENT") return {}; throw e; } // nunca trata arquivo corrompido como vazio (apagaria tudo)
};
const save = async (d: Record<string, string>) => { await fs.mkdir(dir, { recursive: true }); const t = `${kvFile}.tmp`; await fs.writeFile(t, JSON.stringify(d)); await fs.rename(t, kvFile); };
let chain: Promise<unknown> = Promise.resolve();
/** Fila: leituras e escritas do arquivo local nunca se sobrepõem (evita perda de dados em requisições simultâneas). */
function local<T>(f: (d: Record<string, string>) => T, write = false): Promise<T> {
  const run = async () => { const d = await load(), out = f(d); if (write) await save(d); return out; };
  const r = chain.then(run, run); chain = r.catch(() => undefined); return r;
}
const mem = { used: new Map<string, number>(), hits: new Map<string, number>() };

/**
 * Database (Supabase em produção, arquivo em desenvolvimento).
 * Toda chave vira um HMAC opaco e todo valor é cifrado (AES-256-GCM) antes de sair do servidor.
 * Contadores são a única exceção: precisam ser somados pelo banco, mas a chave continua opaca.
 */
export const kv = {
  async get<T>(k: string): Promise<T | null> {
    need(); const o = opaque(k);
    const raw = dbMode === "supabase" ? ((await rest(`hf_kv?k=eq.${o}&select=v`)) as { v: string }[] | null)?.[0]?.v : await local((d) => d[o]);
    return raw ? (open<{ v: T }>(raw)?.v ?? null) : null;
  },
  async set(k: string, v: unknown): Promise<void> {
    need(); const o = opaque(k), val = vault({ v });
    if (dbMode === "supabase") await rest("hf_kv", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ k: o, v: val }) });
    else await local((d) => { d[o] = val; }, true);
  },
  async incr(k: string): Promise<void> {
    need(); const o = opaque(k);
    if (dbMode === "supabase") await rest("rpc/hf_incr", { method: "POST", body: JSON.stringify({ p_key: o }) });
    else await local((d) => { d[o] = String((Number(d[o]) || 0) + 1); }, true);
  },
  async mget(keys: string[]): Promise<(number | null)[]> {
    need(); const os = keys.map(opaque), out = new Map<string, number>();
    if (dbMode === "supabase") {
      for (let i = 0; i < os.length; i += 40) {
        const rows = (await rest(`hf_kv?k=in.(${os.slice(i, i + 40).join(",")})&select=k,v`)) as { k: string; v: string }[] | null;
        for (const r of rows ?? []) out.set(r.k, Number(r.v) || 0);
      }
    } else { const vals = await local((d) => os.map((o) => d[o])); os.forEach((o, i) => { if (vals[i] != null) out.set(o, Number(vals[i]) || 0); }); }
    return os.map((o) => out.get(o) ?? null);
  },
  /** Uso único durável (anti-replay), mesmo com várias instâncias serverless. */
  async consume(jti: string): Promise<boolean> {
    need(); const o = opaque(`jti:${jti}`);
    if (dbMode === "supabase") return (await rest("rpc/hf_consume", { method: "POST", body: JSON.stringify({ p_jti: o }) })) === true;
    const now = Date.now(); for (const [k, e] of mem.used) if (e < now) mem.used.delete(k);
    if (mem.used.has(o)) return false; mem.used.set(o, now + 120_000); return true;
  },
  async hit(id: string, bucket: number): Promise<number> {
    need();
    if (dbMode === "supabase") return Number(await rest("rpc/hf_hit", { method: "POST", body: JSON.stringify({ p_id: id, p_b: bucket }) })) || 1;
    const k = `${id}:${bucket}`, n = (mem.hits.get(k) ?? 0) + 1; mem.hits.set(k, n); if (mem.hits.size > 5000) mem.hits.clear(); return n;
  },
};

export const blobMode = GH && GT ? "github" : isProd ? "off" : "local";
const ghH = () => ({ authorization: `Bearer ${GT}`, accept: "application/vnd.github+json", "user-agent": "humanflare" });
async function ghGet(p: string): Promise<{ sha: string; text: string } | null> {
  const r = await fetch(`https://api.github.com/repos/${GH}/contents/${p}?ref=${BR}`, { headers: ghH(), cache: "no-store" });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`GitHub ${r.status}`);
  const j = await r.json();
  return { sha: j.sha, text: Buffer.from(j.content, "base64").toString("utf8") };
}
async function put(p: string, text: string) {
  if (blobMode === "off") throw new Error("Configure GITHUB_DATA_REPO/TOKEN em produção");
  if (blobMode === "local") { const f = path.join(dir, "gh", p); await fs.mkdir(path.dirname(f), { recursive: true }); return fs.writeFile(f, text); }
  const cur = await ghGet(p);
  const r = await fetch(`https://api.github.com/repos/${GH}/contents/${p}`, { method: "PUT", headers: ghH(), body: JSON.stringify({ message: "sync", content: Buffer.from(text).toString("base64"), branch: BR, sha: cur?.sha }) });
  if (!r.ok) throw new Error(`GitHub PUT ${r.status}`);
}
async function get(p: string): Promise<string | null> {
  if (blobMode === "local") { try { return await fs.readFile(path.join(dir, "gh", p), "utf8"); } catch { return null; } }
  if (blobMode === "off") return null;
  return (await ghGet(p))?.text ?? null;
}
const CHUNK = 3000;
const base = (uid: string, name: string) => `d/${hmacId(`${uid}:${name}`).slice(0, 32)}`;

export async function putDoc(uid: string, name: string, data: object): Promise<void> {
  const parts = vault(data).match(new RegExp(`.{1,${CHUNK}}`, "g")) ?? [], b = base(uid, name);
  for (let i = 0; i < parts.length; i++) await put(`${b}/${i}.chunk`, parts[i]);
  await put(`${b}/manifest`, String(parts.length)); // por último: só vale quando todos os chunks estão gravados
}
export async function getDoc<T>(uid: string, name: string): Promise<T | null> {
  const b = base(uid, name), n = Number(await get(`${b}/manifest`));
  if (!n) return null;
  let enc = ""; for (let i = 0; i < n; i++) enc += (await get(`${b}/${i}.chunk`)) ?? "";
  return open<T>(enc);
}
