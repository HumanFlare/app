/** Escudo (verificação ao entrar no site). Arquivo SEM dependências de servidor: o painel também o importa. */
export type Mode = "off" | "managed" | "strict" | "attack";
export type Rule = { id: string; field: "ip" | "country" | "path" | "ua"; op: "eq" | "contains" | "startsWith" | "cidr"; value: string; action: "allow" | "block" | "challenge" };
export type Shield = { mode: Mode; ttl: number; bic: boolean; rate: { max: number; win: number }; title: string; msg: string; rules: Rule[] };
export type Ev = { t: number; ray: string; act: "pass" | "image" | "block" | "solved"; why: string[]; cc: string; path: string; ip: string; ua: string };

export const TTLS: [number, string][] = [[300, "5 minutos"], [900, "15 minutos"], [1800, "30 minutos"], [3600, "1 hora"], [28800, "8 horas"], [86400, "24 horas"]];
export const DEFAULT_SHIELD: Shield = { mode: "off", ttl: 1800, bic: true, rate: { max: 60, win: 60 }, title: "", msg: "", rules: [] };

const v4 = (ip: string): number | null => {
  const p = ip.split("."); if (p.length !== 4) return null;
  let n = 0; for (const x of p) { if (!/^\d{1,3}$/.test(x) || Number(x) > 255) return null; n = n * 256 + Number(x); }
  return n;
};
export const validCidr = (c: string): boolean => { const [b, m = "32"] = c.split("/"); return v4(b) !== null && /^\d{1,2}$/.test(m) && Number(m) <= 32; };
export function inCidr(ip: string, c: string): boolean {
  const [b, m = "32"] = c.split("/"), a = v4(ip), n = v4(b), bits = Number(m);
  if (a === null || n === null || !(bits >= 0 && bits <= 32)) return false;
  if (bits === 0) return true;
  const mask = (0xffffffff << (32 - bits)) >>> 0;
  return ((a & mask) >>> 0) === ((n & mask) >>> 0);
}

const clamp = (v: number, lo: number, hi: number, d: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d);
const txt = (v: unknown, n: number) => String(v ?? "").replace(/[<>]/g, "").trim().slice(0, n);
const oneOf = <T extends string>(v: unknown, list: readonly T[]): T | null => (list.includes(v as T) ? (v as T) : null);

function cleanRule(r: Partial<Rule>): Rule | null {
  const field = oneOf(r.field, ["ip", "country", "path", "ua"] as const), op = oneOf(r.op, ["eq", "contains", "startsWith", "cidr"] as const), action = oneOf(r.action, ["allow", "block", "challenge"] as const);
  let value = txt(r.value, 100);
  if (!field || !op || !action || !value) return null;
  if (op === "cidr" && (field !== "ip" || !validCidr(value))) return null;
  if (field === "country") { value = value.toUpperCase(); if (op !== "eq" || !/^[A-Z]{2}$/.test(value)) return null; }
  if (field === "ip" && op !== "cidr" && op !== "eq") return null;
  return { id: txt(r.id, 12) || Math.random().toString(16).slice(2, 10), field, op, value, action };
}

export function cleanShield(s?: Partial<Shield>): Shield {
  const d = DEFAULT_SHIELD;
  return {
    mode: oneOf(s?.mode, ["off", "managed", "strict", "attack"] as const) ?? d.mode,
    ttl: TTLS.some(([t]) => t === Number(s?.ttl)) ? Number(s?.ttl) : d.ttl,
    bic: s?.bic !== false,
    rate: { max: clamp(Number(s?.rate?.max ?? d.rate.max), 1, 1000, d.rate.max), win: clamp(Number(s?.rate?.win ?? d.rate.win), 10, 3600, d.rate.win) },
    title: txt(s?.title, 80), msg: txt(s?.msg, 200),
    rules: (Array.isArray(s?.rules) ? s!.rules : []).slice(0, 20).map((r) => cleanRule(r ?? {})).filter((r): r is Rule => !!r),
  };
}

export type Ctx = { ip: string; country: string; path: string; ua: string };
const hit = (r: Rule, c: Ctx): boolean => {
  if (r.op === "cidr") return inCidr(c.ip, r.value);
  const ci = r.field === "ua" || r.field === "path", v = r.field === "ip" ? c.ip : r.field === "country" ? c.country : r.field === "path" ? c.path : c.ua;
  const a = ci ? v.toLowerCase() : v, b = ci ? r.value.toLowerCase() : r.value;
  return r.op === "eq" ? a === b : r.op === "contains" ? a.includes(b) : a.startsWith(b);
};
export const evalRules = (rules: Rule[], c: Ctx): Rule | null => rules.find((r) => hit(r, c)) ?? null;

export function integrity(ua: string, lang: string | null): { risk: number; reasons: string[] } {
  const why: string[] = []; let risk = 0;
  if (!ua) { risk += 0.5; why.push("user_agent_vazio"); }
  else if (/curl|wget|python-requests|aiohttp|httpclient|scrapy|go-http-client|java\/|libwww|okhttp/i.test(ua)) { risk += 0.5; why.push("user_agent_de_script"); }
  else if (/headlesschrome|phantomjs|selenium|puppeteer|playwright/i.test(ua)) { risk += 0.5; why.push("navegador_headless"); }
  if (!lang) { risk += 0.2; why.push("sem_idioma"); }
  return { risk, reasons: why };
}
