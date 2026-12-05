/** WAF de base por padrões. Sem dependências de servidor: o painel importa a lista de regras daqui. */
export type WafMode = "off" | "log" | "block";
export type Waf = { mode: WafMode; level: 1 | 2 | 3; off: string[] };
export type WafInput = { path?: string; query?: string; body?: string; ua?: string };
export const DEFAULT_WAF: Waf = { mode: "off", level: 2, off: [] };

type Rule = { id: string; name: string; level: 1 | 2 | 3; re: RegExp; on?: "ua" };
// Nível 1: assinaturas muito específicas. Nível 2: padrões mais amplos. Nível 3: agressivo (mais falsos positivos).
export const WAF_RULES: Rule[] = [
  { id: "sqli-union", name: "SQL Injection: UNION SELECT", level: 1, re: /\bunion\b[\s\S]{0,40}\bselect\b/i },
  { id: "sqli-tautologia", name: "SQL Injection: tautologia (' OR 1=1)", level: 1, re: /['"]\s*(or|and)\s+['"\d][^=]{0,20}=\s*['"\d]/i },
  { id: "sqli-tempo", name: "SQL Injection: atraso (sleep, benchmark)", level: 1, re: /\b(sleep|benchmark|pg_sleep)\s*\(|waitfor\s+delay/i },
  { id: "sqli-empilhada", name: "SQL Injection: comandos empilhados", level: 2, re: /;\s*(drop|alter|truncate|insert|update|delete)\b/i },
  { id: "sqli-comentario", name: "SQL Injection: aspas seguidas de comentário", level: 2, re: /['"]\s*(--|#|\/\*)/ },
  { id: "sqli-palavras", name: "SQL: SELECT ... FROM e similares", level: 3, re: /\b(select|insert|update|delete|drop)\b[\s\S]{0,40}\b(from|into|table|set)\b/i },
  { id: "xss-script", name: "XSS: tag script", level: 1, re: /<\s*script\b/i },
  { id: "xss-evento", name: "XSS: atributo de evento (onerror=...)", level: 1, re: /\bon(error|load|click|mouseover|focus)\s*=/i },
  { id: "xss-js-url", name: "XSS: URL javascript:", level: 1, re: /javascript\s*:/i },
  { id: "xss-tags", name: "XSS: tags img, svg, iframe, object", level: 2, re: /<\s*(img|svg|iframe|object|embed|body)\b[^>]*>/i },
  { id: "xss-angulo", name: "XSS: qualquer marcação HTML", level: 3, re: /<[a-z!/]/i },
  { id: "caminho-travessia", name: "Travessia de diretórios (../)", level: 1, re: /\.\.[/\\]/ },
  { id: "arquivo-sensivel", name: "Arquivos sensíveis (/etc/passwd, win.ini)", level: 1, re: /\/etc\/(passwd|shadow)|\bwin\.ini\b|\/proc\/self/i },
  { id: "byte-nulo", name: "Byte nulo", level: 1, re: /\u0000/ },
  { id: "log4shell", name: "Log4Shell (${jndi:...})", level: 1, re: /\$\{\s*jndi\s*:/i },
  { id: "cmd-encadeado", name: "Injeção de comando (; cat, | whoami)", level: 2, re: /[;&|]\s*(cat|ls|id|whoami|uname|curl|wget|nc|bash|sh|powershell)\b/i },
  { id: "cmd-substituicao", name: "Injeção de comando (`cmd`, $(cmd))", level: 2, re: /`[^`]+`|\$\([^)]*\)/ },
  { id: "rfi", name: "Inclusão remota de arquivo (file=http://...)", level: 2, re: /\b(include|require|file|src|url)=(https?|ftp):\/\//i },
  { id: "scanner", name: "Scanner de vulnerabilidades no User-Agent", level: 2, re: /sqlmap|nikto|nmap|masscan|acunetix|nessus|dirbuster|gobuster|wpscan/i, on: "ua" },
];

const dec = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
// Decodifica duas vezes (pega %252e) e remove comentários SQL usados para esconder palavras (UN/**/ION).
const norm = (s: string) => dec(dec(s)).replace(/\/\*[\s\S]*?\*\//g, " ").slice(0, 8192);

/** Ids das regras que casaram. Os parâmetros da query são inspecionados um a um (o "&id=5" da URL não é comando). */
export function inspect(i: WafInput, w: Waf): string[] {
  if (w.mode === "off") return [];
  const q = new URLSearchParams(i.query ?? "");
  const hay = [i.path ?? "", ...[...q].map(([k, v]) => `${k}=${v}`), i.body ?? ""].map(norm).join("\n");
  return WAF_RULES.filter((r) => r.level <= w.level && !w.off.includes(r.id) && r.re.test(r.on === "ua" ? i.ua ?? "" : hay)).map((r) => r.id);
}
export const wafHits = (w: Waf | undefined, i: WafInput): string[] => (w ? inspect(i, w) : []).map((id) => `waf:${id}`);

export function cleanWaf(w?: Partial<Waf>): Waf {
  const known = new Set(WAF_RULES.map((r) => r.id));
  return {
    mode: w?.mode === "log" || w?.mode === "block" ? w.mode : "off",
    level: w?.level === 1 || w?.level === 3 ? w.level : 2,
    off: (Array.isArray(w?.off) ? w!.off : []).filter((id) => known.has(id)).slice(0, 30),
  };
}
