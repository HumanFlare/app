import { promises as fs } from "fs";
import path from "path";
import { hmacId, open, vault } from "./crypto";
import { isProd } from "./env";

const UP = process.env.UPSTASH_REDIS_REST_URL, UT = process.env.UPSTASH_REDIS_REST_TOKEN;
const GH = process.env.GITHUB_DATA_REPO, GT = process.env.GITHUB_DATA_TOKEN, BR = process.env.GITHUB_DATA_BRANCH ?? "main";
const dir = path.join(process.cwd(), ".data");

async function up(cmd: (string | number)[]): Promise<unknown> {
  const r = await fetch(UP!, { method: "POST", headers: { authorization: `Bearer ${UT}` }, body: JSON.stringify(cmd), cache: "no-store" });
  if (!r.ok) throw new Error(`Upstash ${r.status}`);
  return (await r.json()).result;
}
const need = () => { if (!UP && isProd) throw new Error("Configure UPSTASH_REDIS_REST_URL/TOKEN em produção"); };
const kvFile = path.join(dir, "kv.json");
const load = async (): Promise<Record<string, string>> => { try { return JSON.parse(await fs.readFile(kvFile, "utf8")); } catch { return {}; } };
const save = async (d: Record<string, string>) => { await fs.mkdir(dir, { recursive: true }); await fs.writeFile(kvFile, JSON.stringify(d)); };
const parse = <T>(v: unknown): T | null => (v == null ? null : (JSON.parse(String(v)) as T));

/** Database de contas e contadores: Upstash em produção, arquivo local em desenvolvimento. */
export const kv = {
  async get<T>(k: string): Promise<T | null> { need(); return parse<T>(UP ? await up(["GET", k]) : (await load())[k]); },
  async set(k: string, v: unknown): Promise<void> {
    need(); const s = JSON.stringify(v);
    if (UP) await up(["SET", k, s]); else { const d = await load(); d[k] = s; await save(d); }
  },
  async incr(k: string): Promise<void> {
    need();
    if (UP) await up(["INCR", k]); else { const d = await load(); d[k] = String((Number(d[k]) || 0) + 1); await save(d); }
  },
  async mget(keys: string[]): Promise<(number | null)[]> {
    need(); if (!keys.length) return [];
    if (UP) return ((await up(["MGET", ...keys])) as unknown[]).map((v) => parse<number>(v));
    const d = await load();
    return keys.map((k) => parse<number>(d[k]));
  },
};

export const blobMode = GH && GT ? "github" : isProd ? "off" : "local";

async function ghGet(p: string): Promise<{ sha: string; text: string } | null> {
  const r = await fetch(`https://api.github.com/repos/${GH}/contents/${p}?ref=${BR}`, { headers: ghH(), cache: "no-store" });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`GitHub ${r.status}`);
  const j = await r.json();
  return { sha: j.sha, text: Buffer.from(j.content, "base64").toString("utf8") };
}
const ghH = () => ({ authorization: `Bearer ${GT}`, accept: "application/vnd.github+json", "user-agent": "humanflare" });
async function put(p: string, text: string) {
  if (blobMode === "off") throw new Error("Configure GITHUB_DATA_REPO/TOKEN em produção");
  if (blobMode === "local") { const f = path.join(dir, "gh", p); await fs.mkdir(path.dirname(f), { recursive: true }); return fs.writeFile(f, text); }
  const cur = await ghGet(p);
  const r = await fetch(`https://api.github.com/repos/${GH}/contents/${p}`, {
    method: "PUT", headers: ghH(),
    body: JSON.stringify({ message: "sync", content: Buffer.from(text).toString("base64"), branch: BR, sha: cur?.sha }),
  });
  if (!r.ok) throw new Error(`GitHub PUT ${r.status}`);
}
async function get(p: string): Promise<string | null> {
  if (blobMode === "local") { try { return await fs.readFile(path.join(dir, "gh", p), "utf8"); } catch { return null; } }
  if (blobMode === "off") return null;
  return (await ghGet(p))?.text ?? null;
}

const CHUNK = 3000;
const base = (uid: string, name: string) => `d/${hmacId(`${uid}:${name}`).slice(0, 32)}`;

/** Criptografa o documento e grava em vários arquivos .chunk (nomes opacos) no repositório. */
export async function putDoc(uid: string, name: string, data: object): Promise<void> {
  const enc = vault(data);
  const parts = enc.match(new RegExp(`.{1,${CHUNK}}`, "g")) ?? [];
  const b = base(uid, name);
  for (let i = 0; i < parts.length; i++) await put(`${b}/${i}.chunk`, parts[i]);
  await put(`${b}/manifest`, String(parts.length)); // por último: só vale quando todos os chunks estão gravados
}
export async function getDoc<T>(uid: string, name: string): Promise<T | null> {
  const b = base(uid, name);
  const n = Number(await get(`${b}/manifest`));
  if (!n) return null;
  let enc = "";
  for (let i = 0; i < n; i++) enc += (await get(`${b}/${i}.chunk`)) ?? "";
  return open<T>(enc);
}
