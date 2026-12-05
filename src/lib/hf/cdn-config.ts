/** CDN do Humanflare: tipos e validação. SEM dependências de servidor (o painel também importa). */
export type CdnRule = { id: string; prefix: string; ttl: number };
export type Cdn = { on: boolean; origin: string; ttl: number; rules: CdnRule[]; signed: boolean; cors: "" | "*"; epoch: number };
export const DEFAULT_CDN: Cdn = { on: false, origin: "", ttl: 3600, rules: [], signed: false, cors: "", epoch: 0 };
export const CDN_TTLS: [number, string][] = [[0, "Sem cache"], [60, "1 minuto"], [300, "5 minutos"], [3600, "1 hora"], [86400, "1 dia"], [604800, "7 dias"], [2592000, "30 dias"], [31536000, "1 ano"]];

export const hostOf = (u: string): string => { try { return new URL(u).hostname.toLowerCase(); } catch { return ""; } };
export const underDomain = (host: string, domain: string): boolean => host === domain || host.endsWith(`.${domain}`);
export const coveredBy = (host: string, verified: string[]): boolean => !!host && verified.some((d) => underDomain(host, d));

export function cleanPath(p: unknown): string | null {
  const s = String(p ?? "");
  if (!s.startsWith("/") || s.length > 500 || /[\\\u0000-\u001f]/.test(s)) return null;
  return s.split("/").slice(1).some((x) => x === ".." || x === ".") ? null : s;
}

/** Valida a configuração vinda do navegador. A origem precisa estar num domínio VERIFICADO (impede usar o CDN como proxy aberto). */
export function cleanCdn(c: Partial<Cdn> | undefined, verified: string[], prev: Cdn = DEFAULT_CDN): { cdn: Cdn; error?: string } {
  const ttl = (v: unknown, d: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(31536000, Math.max(0, n)) : d; };
  let origin = "";
  if (c?.origin) {
    try {
      const u = new URL(String(c.origin).trim());
      if (u.protocol !== "https:" || u.username || u.password) return { cdn: prev, error: "A origem precisa usar https e não pode ter usuário ou senha." };
      if (!coveredBy(u.hostname.toLowerCase(), verified)) return { cdn: prev, error: "A origem precisa estar em um domínio verificado deste site." };
      origin = (u.origin + u.pathname).replace(/\/+$/, "");
    } catch { return { cdn: prev, error: "Endereço de origem inválido." }; }
  }
  const rules = (Array.isArray(c?.rules) ? c!.rules : []).slice(0, 20).map((r) => ({ id: String(r?.id ?? "").slice(0, 12) || Math.random().toString(16).slice(2, 10), prefix: String(r?.prefix ?? ""), ttl: ttl(r?.ttl, 3600) })).filter((r) => cleanPath(r.prefix));
  const on = !!c?.on;
  if (on && !origin) return { cdn: prev, error: "Informe a origem para ativar o CDN." };
  return { cdn: { on, origin, ttl: ttl(c?.ttl, 3600), rules, signed: !!c?.signed, cors: c?.cors === "*" ? "*" : "", epoch: prev.epoch } };
}

export function ttlFor(c: Cdn, path: string): number {
  let best: CdnRule | null = null;
  for (const r of c.rules) if (path.startsWith(r.prefix) && (!best || r.prefix.length > best.prefix.length)) best = r;
  return best ? best.ttl : c.ttl;
}
