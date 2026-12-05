export {};

/* eslint-disable */
// Teste ponta a ponta sem navegador: chama as rotas direto. `tsx tests/e2e.ts` (banco local) e `tsx tests/e2e.ts sb` (Supabase simulado).
const SB = process.argv.includes("sb");
const DB = new Map<string, string>(), used = new Set<string>(), hits = new Map<string, number>();
process.env.PING_EMAIL = "ping@empresa.com"; process.env.PING_PASSWORD = "ping-senha-muito-forte"; process.env.VERCEL_API_TOKEN = "vt"; process.env.VERCEL_PROJECT_ID = "prj";
if (SB) { process.env.SUPABASE_URL = "https://mock.supabase.co"; process.env.SUPABASE_SERVICE_ROLE_KEY = "svc"; }
const originLog: any[] = [], purgeCalls: any[] = [];
const big = () => new ReadableStream({ start(c) { const ch = new Uint8Array(1024 * 1024).fill(7); for (let i = 0; i < 6; i++) c.enqueue(ch); c.close(); } });
(globalThis as any).fetch = async (url: any, init: any = {}) => {
  const u = new URL(String(url)), j = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json" } });
  if (u.host === "mock.supabase.co") {
    const p = u.pathname.replace("/rest/v1/", ""), body = init.body ? JSON.parse(init.body) : null;
    if (init.headers?.apikey !== "svc") return j({}, 401);
    if (p === "hf_kv" && init.method === "POST") { DB.set(body.k, body.v); return new Response(null, { status: 201 }); }
    if (p === "hf_kv") { const f = u.searchParams.get("k")!, keys = f.startsWith("eq.") ? [f.slice(3)] : f.slice(4, -1).split(","); if (keys.length > 40) return j({}, 414); return j(keys.filter((k) => DB.has(k)).map((k) => ({ k, v: DB.get(k) }))); }
    if (p === "rpc/hf_incr") { const n = (Number(DB.get(body.p_key)) || 0) + 1; DB.set(body.p_key, String(n)); return j(n); }
    if (p === "rpc/hf_consume") { if (used.has(body.p_jti)) return j(false); used.add(body.p_jti); return j(true); }
    if (p === "rpc/hf_hit") { const k = body.p_id + body.p_b, n = (hits.get(k) ?? 0) + 1; hits.set(k, n); return j(n); }
    return j({}, 404);
  }
  if (u.host === "api.vercel.com") { purgeCalls.push({ url: u.toString(), body: JSON.parse(init.body), auth: init.headers.authorization }); return j({}); }
  if (u.host.endsWith("exemplo.com")) {
    originLog.push({ host: u.host, path: u.pathname + u.search, headers: init.headers ?? {} }); const p = decodeURIComponent(u.pathname);
    if (p === "/base/img/logo.png") return new Response(new Uint8Array([1, 2, 3, 4]), { headers: { "content-type": "image/png", etag: '"abc"', "content-encoding": "gzip", "content-length": "999", "cache-control": "public, max-age=60" } });
    if (p === "/base/private.json") return new Response("{}", { headers: { "content-type": "application/json", "cache-control": "private" } });
    if (p === "/base/big.bin") return new Response(big(), { headers: { "content-type": "application/octet-stream" } });
    if (p === "/base/redir") return new Response(null, { status: 302, headers: { location: "http://169.254.169.254/" } });
    if (p === "/base/boom") return new Response("x", { status: 500 });
    if (p === "/base/a b.txt") return new Response("espaço", { headers: { "content-type": "text/plain" } });
    if (p === "/base/s.png") return new Response(new Uint8Array([9, 9]), { headers: { "content-type": "image/png" } });
    return new Response("nope", { status: 404 });
  }
  return new Response("?", { status: 404 });
};
let TXT = false, SITEKEY = "";
(globalThis as any).__hf_lookup = async (h: string) => [{ address: h.startsWith("interno.") ? "10.0.0.7" : "93.184.216.34" }];

let fails = 0;
const ok = (c: unknown, m: string) => { console.log(c ? "  ok  " : "  FALHOU", m); if (!c) fails++; };
const O = "http://localhost:3000", UA = "Mozilla/5.0 (X11) Chrome/120";
let sess = "", pingc = "";
const human = { moves: Array.from({ length: 60 }, (_, i) => [100 + i * 7 + Math.sin(i) * 15, 200 + Math.cos(i / 3) * 40 + i, i * 20 + (i % 5) * 3]), clicks: 1, keys: 0, dwell: 3200, touch: false, webdriver: false, plugins: 3, langs: 2 };
const robot = { moves: [], clicks: 0, keys: 0, dwell: 50, touch: false, webdriver: true, plugins: 0, langs: 0 };
const meh = { moves: [[1, 1, 1], [2, 2, 2]], clicks: 0, keys: 0, dwell: 200, touch: false, webdriver: false, plugins: 2, langs: 1 };
const mid = { ...human, dwell: 200 };

(async () => {
  const R = (m: string) => import(m);
  const ch = await R("@/app/api/challenge/route"), img = await R("@/app/api/image/route"), acc = await R("@/app/api/account/route");
  const sit = await R("@/app/api/sites/route"), dash = await R("@/app/api/dashboard/route"), hl = await R("@/app/api/health/route");
  const png = await R("@/app/api/ping/route"), pil = await R("@/app/api/ping/login/route");
  const sc = await R("@/app/api/shield/check/route"), si = await R("@/app/api/shield/image/route"), sx = await R("@/app/api/shield/exchange/route"), se = await R("@/app/api/shield/events/route");
  const cdn = await R("@/app/cdn/[zone]/[...path]/route"), csign = await R("@/app/api/cdn/sign/route"), cpurge = await R("@/app/api/cdn/purge/route");
  const winspect = await R("@/app/api/waf/inspect/route");
  const { seal, open, hashPw, checkPw, sha256 } = await R("@/lib/hf/crypto");
  // Importação dinâmica perde a assinatura genérica de open; este adaptador recupera a tipagem no teste.
  const openAs = <T>(token: string): T | null => open(token) as T | null;
  const { getDoc, putDoc } = await R("@/lib/hf/store"), { cleanPreset } = await R("@/lib/hf/preset");
  const { domainToken } = await R("@/lib/hf/domains"), { signPath, pathTag, isPrivateIp } = await R("@/lib/hf/cdn-server"), { inspect, cleanWaf } = await R("@/lib/hf/waf");
  (globalThis as any).__hf_txt = async (name: string) => (TXT ? [[domainToken(SITEKEY, name.replace("_humanflare.", ""))]] : []);

  const call = async (h: any, path: string, body?: object, method = "POST", extra: Record<string, string> = {}, cookies = true) => {
    const cookie = cookies ? [sess && "hf_session=" + sess, pingc && "hf_ping=" + pingc].filter(Boolean).join("; ") : "";
    const res: Response = await h(new Request(O + path, { method, headers: { "content-type": "application/json", origin: O, cookie, "x-forwarded-for": "9.9." + Math.floor(Math.random() * 250) + "." + Math.floor(Math.random() * 250), ...extra }, body: body ? JSON.stringify(body) : undefined }));
    const s = res.headers.get("set-cookie") ?? "", a = s.match(/hf_session=([\w-]+)/), b = s.match(/hf_ping=([\w-]+)/); if (a) sess = a[1]; if (b) pingc = b[1];
    const ct = res.headers.get("content-type") ?? "";
    return { s: res.status, j: (ct.includes("json") ? await res.json().catch(() => ({})) : {}) as any, h: res.headers };
  };

  console.log(SB ? "=== MODO SUPABASE (REST simulado) ===" : "=== MODO LOCAL ===");
  console.log("cripto e utilidades");
  ok(openAs<{ a: number }>(seal({ a: 1 }, 60))?.a === 1 && open(seal({ a: 1 }, -1)) === null, "seal/open e expiração");
  const hh = await hashPw("senha-forte-123"); ok(await checkPw("senha-forte-123", hh) && !(await checkPw("x", hh)), "scrypt");
  ok(cleanPreset({ accent: "javascript:x", radius: 999, mode: "auto" } as never).radius === 24, "preset saneado");
  ok(["127.0.0.1", "10.1.2.3", "169.254.169.254", "192.168.0.1", "172.20.1.1", "::1", "fd00::1", "::ffff:7f00:1", "0.0.0.0", "100.64.0.1"].every(isPrivateIp) && !isPrivateIp("93.184.216.34"), "isPrivateIp bloqueia redes internas e metadados de nuvem");
  let r = await call(hl.GET, "/api/health", undefined, "GET"); ok(r.j.secret && r.j.database === (SB ? "supabase" : "local") && r.j.assets.includes("cdn.files.joaoricardo.space/humanflare/assets"), "health");

  console.log("verificação, conta e ping (regressão)");
  r = await call(ch.POST, "/api/challenge", { siteKey: "pk_internal", signals: human }); ok(r.j.status === "pass", "humano passa"); const tok0 = r.j.token;
  r = await call(ch.POST, "/api/challenge", { siteKey: "pk_internal", signals: robot }); ok(r.j.status === "block", "robô bloqueado");
  r = await call(ch.POST, "/api/challenge", { siteKey: "pk_internal", signals: meh }); const tk = r.j.challenge; ok(r.j.status === "image" && tk.tiles.length === 9, "suspeito recebe imagens");
  r = await call(img.POST, "/api/image", { ticket: tk.ticket, picks: openAs<{ correct: number[] }>(tk.ticket)!.correct }); ok(r.j.ok && r.j.token, "imagem certa gera token");
  r = await call(acc.POST, "/api/account", { op: "signup", email: "a@empresa.com", password: "senha-forte-123", hf: tok0 }); ok(r.j.ok, "cadastro");
  r = await call(acc.POST, "/api/account", { op: "signup", email: "b@empresa.com", password: "senha-forte-123", hf: tok0 }); ok(r.s === 403, "token humano reutilizado é negado");
  const mine = sess; sess = "";
  r = await call(pil.POST, "/api/ping/login", { email: "ping@empresa.com", password: "errada" }); ok(r.s === 401, "ping: senha errada = 401");
  r = await call(pil.POST, "/api/ping/login", { email: "ping@empresa.com", password: "ping-senha-muito-forte" }); ok(r.j.ok, "ping: login");
  r = await call(png.GET, "/api/ping", undefined, "GET"); ok(r.j.ok && r.j.count === 1, "ping grava e lê no banco");
  r = await call(dash.GET, "/api/dashboard", undefined, "GET"); ok(r.s === 401, "cookie de ping não abre o dashboard");
  pingc = ""; sess = mine;

  console.log("sites e sensibilidade");
  r = await call(sit.POST, "/api/sites", { op: "create", name: "Loja", origin: "https://loja.com" }); ok(r.j.ok, "site criado"); const { key, secret } = r.j; SITEKEY = key;
  r = await call(ch.POST, "/api/challenge", { siteKey: key, signals: mid }, "POST", { origin: "https://loja.com" }); ok(r.j.status === "image", "equilibrado: sinal médio pede imagens");
  await call(sit.POST, "/api/sites", { op: "level", key, level: "relaxed" });
  r = await call(ch.POST, "/api/challenge", { siteKey: key, signals: mid }, "POST", { origin: "https://loja.com" }); ok(r.j.status === "pass", "relaxado: mesmo sinal passa");
  await call(sit.POST, "/api/sites", { op: "level", key, level: "balanced" });

  console.log("escudo (verificação ao entrar)");
  const ret = "https://loja.com/painel?x=1";
  const rules = [{ field: "country", op: "eq", value: "ru", action: "block" }, { field: "ip", op: "cidr", value: "203.0.113.0/24", action: "allow" }, { field: "country", op: "contains", value: "br", action: "block" }, { field: "ip", op: "cidr", value: "999.1.1.1/8", action: "block" }, { field: "path", op: "startsWith", value: "/admin", action: "challenge" }];
  r = await call(sit.POST, "/api/sites", { op: "shield", key, shield: { mode: "managed", ttl: 900, bic: true, rate: { max: 5, win: 60 }, title: "Checando", msg: "Bloqueado", rules } });
  ok(r.j.ok && r.j.shield.ttl === 900 && r.j.shield.rules.length === 3 && r.j.shield.rules[0].value === "RU", "regras inválidas são descartadas e país vira maiúsculo");
  const chk = (signals: object, h: Record<string, string> = {}, rt = ret) => call(sc.POST, "/api/shield/check", { siteKey: key, ret: rt, signals }, "POST", { "user-agent": UA, "accept-language": "pt-BR", ...h });
  r = await chk(human); ok(r.j.status === "pass" && r.j.ray && new URL(r.j.redirect).searchParams.get("hf_code") && new URL(r.j.redirect).origin === "https://loja.com" && new URL(r.j.redirect).searchParams.get("x") === "1", "humano passa e volta com hf_code");
  const code = new URL(r.j.redirect).searchParams.get("hf_code")!;
  r = await chk(human, {}, "https://malvado.com/"); ok(r.s === 400 && r.j.error === "ret", "retorno para domínio não autorizado é recusado (sem redirecionamento aberto)");
  r = await chk(human, { "x-vercel-ip-country": "RU" }); ok(r.j.status === "block", "regra: país RU bloqueado");
  r = await chk(robot, { "x-forwarded-for": "203.0.113.9" }); ok(r.j.status === "pass", "regra: faixa 203.0.113.0/24 permitida mesmo com robô");
  r = await chk(robot); ok(r.j.status === "block", "robô é bloqueado");
  r = await chk(human, { "user-agent": "curl/8.0" }); ok(r.j.status === "image", "integridade do navegador: user-agent de script vira desafio");
  r = await chk(human, {}, "https://loja.com/admin/users"); ok(r.j.status === "image", "regra: caminho /admin sempre desafia");
  r = await call(si.POST, "/api/shield/image", { ticket: r.j.challenge.ticket, picks: [0, 1, 2, 3, 4, 5, 6, 7, 8] }); ok(r.j.ok === false, "desafio do escudo: resposta errada");
  r = await chk(human, {}, "https://loja.com/admin/users"); const st2 = r.j.challenge, cor = openAs<{ correct: number[] }>(st2.ticket)!.correct;
  r = await call(si.POST, "/api/shield/image", { ticket: st2.ticket, picks: cor }); ok(r.j.ok && new URL(r.j.redirect).searchParams.get("hf_code") && new URL(r.j.redirect).pathname === "/admin/users", "desafio resolvido volta ao caminho original com hf_code");
  r = await call(si.POST, "/api/shield/image", { ticket: st2.ticket, picks: cor }); ok(r.j.ok === false, "ticket do escudo é de uso único");
  r = await call(sx.POST, "/api/shield/exchange", { siteKey: key, secret: "sk_errada", code }); ok(!r.j.ok, "exchange com secret errada falha");
  r = await call(sx.POST, "/api/shield/exchange", { siteKey: key, secret, code });
  const [h64, p64, s64] = String(r.j.clearance).split("."), claims = JSON.parse(Buffer.from(p64, "base64url").toString());
  const { createHmac } = await import("crypto");
  ok(r.j.ok && createHmac("sha256", secret).update(h64 + "." + p64).digest("base64url") === s64 && claims.sub === key && claims.exp - claims.iat === 900 && claims.b === sha256(UA).slice(0, 16) && claims.rid === r.j.ray, "credencial JWT HS256: assinatura, ttl 900 e vínculo com o user-agent");
  r = await call(sx.POST, "/api/shield/exchange", { siteKey: key, secret, code }); ok(!r.j.ok, "hf_code é de uso único");
  let last: any; for (let i = 0; i < 7; i++) last = await chk(human, { "x-forwarded-for": "198.51.100.77" });
  ok(last.j.status === "block", "limite de requisições do escudo (5/min) bloqueia o excesso");
  await call(sit.POST, "/api/sites", { op: "shield", key, shield: { mode: "attack", ttl: 900, bic: true, rate: { max: 100, win: 60 }, rules: [] } });
  r = await chk({ ...human, dwell: 3200 }); ok(r.j.status === "image", "sob ataque: passar rápido demais vira desafio");
  r = await chk({ ...human, dwell: 5300 }); ok(r.j.status === "pass", "sob ataque: quem espera os 5 segundos passa");
  r = await call(se.GET, "/api/shield/events?site=" + key, undefined, "GET"); ok(r.s === 200 && r.j.events.length >= 8 && r.j.reasons.length > 0 && !JSON.stringify(r.j).includes("198.51.100"), "eventos com motivos e sem IP em texto puro");
  r = await call(se.GET, "/api/shield/events?site=pk_naoexiste", undefined, "GET"); ok(r.s === 404, "eventos de site alheio = 404");

  console.log("domínios verificados");
  for (const h of ["localhost", "1.2.3.4", "exemplo", "-ruim.com", "a b.com"]) { r = await call(sit.POST, "/api/sites", { op: "domain-add", key, host: h }); if (r.j.ok) ok(false, "domínio inválido aceito: " + h); }
  ok(true, "domínios inválidos recusados (localhost, IP, sem TLD, hífen inicial, espaço)");
  r = await call(sit.POST, "/api/sites", { op: "domain-add", key, host: "https://Exemplo.com/algo" }); ok(r.j.ok && r.j.host === "exemplo.com" && r.j.name === "_humanflare.exemplo.com" && r.j.value.startsWith("humanflare-verify="), "domínio normalizado e instruções do TXT");
  r = await call(sit.POST, "/api/sites", { op: "domain-verify", key, host: "exemplo.com" }); ok(r.j.verified === false, "sem o TXT: não verificado");
  TXT = true; r = await call(sit.POST, "/api/sites", { op: "domain-verify", key, host: "exemplo.com" }); ok(r.j.verified === true, "com o TXT correto: verificado");
  await call(sit.POST, "/api/sites", { op: "domain-add", key, host: "interno.exemplo.com" });

  console.log("CDN");
  const bad = async (c: object) => (await call(sit.POST, "/api/sites", { op: "cdn", key, cdn: c })).j;
  ok(!(await bad({ on: true, origin: "https://assets.outro.com" })).ok, "origem em domínio NÃO verificado é recusada (sem proxy aberto)");
  ok(!(await bad({ on: true, origin: "http://assets.exemplo.com" })).ok && !(await bad({ on: true, origin: "https://u:p@assets.exemplo.com" })).ok && !(await bad({ on: true })).ok, "http, credenciais na URL e origem vazia são recusados");
  r = await call(sit.POST, "/api/sites", { op: "cdn", key, cdn: { on: true, origin: "https://assets.exemplo.com/base/", ttl: 3600, rules: [{ prefix: "/img/", ttl: 86400 }, { prefix: "sem-barra", ttl: 5 }, { prefix: "/x/../y", ttl: 5 }], signed: false, cors: "*", epoch: 99 } });
  ok(r.j.ok && r.j.cdn.origin === "https://assets.exemplo.com/base" && r.j.cdn.rules.length === 1 && r.j.cdn.epoch === 0, "CDN salvo: origem normalizada, regras inválidas descartadas, epoch não editável");
  const get = (p: string, h: Record<string, string> = {}, m = "GET") => cdn[m](new Request(O + "/cdn/" + key + p, { method: m, headers: h }));
  let x: Response = await get("/img/logo.png", { cookie: "hf_session=" + mine, authorization: "Bearer x" }), buf = new Uint8Array(await x.arrayBuffer());
  ok(x.status === 200 && buf.length === 4 && buf[0] === 1, "serve o arquivo da origem");
  ok(x.headers.get("vercel-cdn-cache-control")!.includes("s-maxage=86400") && x.headers.get("cache-control") === "public, max-age=300" && x.headers.get("x-humanflare-cache") === "MISS", "regra /img/ aplica TTL de 1 dia e cabeçalhos de cache da CDN");
  ok(x.headers.get("vercel-cache-tag") === `hf-${key},${pathTag(key, "/img/logo.png")}`, "tags de cache por zona e por caminho");
  ok(!x.headers.has("content-encoding") && x.headers.get("content-length") !== "999" && x.headers.get("x-content-type-options") === "nosniff" && x.headers.get("content-security-policy") === "sandbox" && x.headers.get("access-control-allow-origin") === "*" && x.headers.get("etag") === '"abc"', "remove content-encoding/length da origem; nosniff, CSP sandbox, CORS e ETag");
  const up = originLog.at(-1); ok(up.headers["user-agent"].startsWith("Humanflare-CDN") && !JSON.stringify(up.headers).toLowerCase().includes("cookie") && !JSON.stringify(up.headers).includes("Bearer"), "cookies e Authorization do visitante NÃO vão para a origem");
  x = await get("/private.json"); ok(x.status === 200 && x.headers.get("cache-control") === "no-store" && x.headers.get("x-humanflare-cache") === "BYPASS" && !x.headers.has("vercel-cdn-cache-control"), "origem com Cache-Control private não é cacheada");
  x = await get("/inexistente"); ok(x.status === 404 && x.headers.get("cache-control") === "no-store", "404 da origem passa e não é cacheado");
  x = await get("/boom"); ok(x.status === 502, "erro 500 da origem vira 502");
  x = await get("/redir"); ok(x.status === 502, "redirecionamento da origem não é seguido (anti-SSRF)");
  x = await get("/big.bin"); let n = 0; const rd = x.body!.getReader(); for (;;) { const c = await rd.read(); if (c.done) break; n += c.value.length; }
  ok(x.status === 200 && n === 6 * 1024 * 1024, "arquivo de 6 MB passa em streaming (acima do teto de 4,5 MB bufferizado)");
  x = await get("/a%20b.txt"); ok(x.status === 200 && (await x.text()) === "espaço" && originLog.at(-1).path === "/base/a%20b.txt", "nome com espaço é codificado corretamente");
  x = await get("/img/logo.png?v=3"); ok(originLog.at(-1).path === "/base/img/logo.png?v=3", "query string (?v=) vai para a origem e para a chave de cache");
  x = await get("/a%2fb"); ok(x.status === 400, "%2f dentro do segmento é recusado");
  x = await get("/a%5cb"); ok(x.status === 400, "barra invertida é recusada");
  const before = originLog.length; x = await get("/img/%2e%2e/%2e%2e/segredo"); ok(!originLog.slice(before).some((o) => !o.path.startsWith("/base/")), "travessia com %2e%2e nunca sai do prefixo da origem");
  x = await get("/img/logo.png", {}, "HEAD"); ok(x.status === 200 && (await x.text()) === "", "HEAD devolve cabeçalhos sem corpo");
  r = await call(cdn.GET, "/cdn/pk_naoexiste/a.png", undefined, "GET"); ok(r.s === 404, "zona inexistente = 404");
  await call(sit.POST, "/api/sites", { op: "cdn", key, cdn: { on: true, origin: "https://interno.exemplo.com", ttl: 60 } });
  const nIn = originLog.filter((o) => o.host === "interno.exemplo.com").length; x = await get("/x.png"); ok(x.status === 403 && originLog.filter((o) => o.host === "interno.exemplo.com").length === nIn, "origem que resolve para IP privado (10.0.0.7) é bloqueada ANTES de qualquer conexão");
  await call(sit.POST, "/api/sites", { op: "cdn", key, cdn: { on: true, origin: "https://assets.exemplo.com/base", ttl: 3600, signed: true } });
  x = await get("/s.png"); ok(x.status === 403, "modo assinado: sem assinatura = 403");
  r = await call(csign.POST, "/api/cdn/sign", { siteKey: key, secret: "sk_errada", path: "/s.png", ttl: 120 }); ok(r.s === 401, "assinar com secret errada = 401");
  r = await call(csign.POST, "/api/cdn/sign", { siteKey: key, secret, path: "/../x", ttl: 120 }); ok(r.s === 400, "assinar caminho com .. = 400");
  r = await call(csign.POST, "/api/cdn/sign", { siteKey: key, secret, path: "/s.png", ttl: 120 }); ok(r.j.ok, "URL assinada gerada"); const signed = new URL(r.j.url);
  x = await cdn.GET(new Request(signed)); ok(x.status === 200 && Number(/s-maxage=(\d+)/.exec(x.headers.get("vercel-cdn-cache-control")!)![1]) <= 120, "URL assinada vale e o cache nunca dura mais que a assinatura (<=120s)");
  const t1 = new URL(signed); t1.pathname = t1.pathname.replace("s.png", "img/logo.png"); x = await cdn.GET(new Request(t1)); ok(x.status === 403, "assinatura de outro arquivo não vale");
  const t2 = new URL(signed); t2.searchParams.set("hf_exp", String(Math.floor(Date.now() / 1000) + 999999)); x = await cdn.GET(new Request(t2)); ok(x.status === 403, "prazo adulterado invalida a assinatura");
  const past = Math.floor(Date.now() / 1000) - 5, t3 = new URL(signed); t3.searchParams.set("hf_exp", String(past)); t3.searchParams.set("hf_sig", signPath(key, "/s.png", past, 0)); x = await cdn.GET(new Request(t3)); ok(x.status === 403, "assinatura expirada é recusada");
  await call(sit.POST, "/api/sites", { op: "cdn-revoke", key }); x = await cdn.GET(new Request(signed)); ok(x.status === 403, "revogar invalida todas as URLs assinadas antigas");
  r = await call(csign.POST, "/api/cdn/sign", { siteKey: key, secret, path: "/s.png", ttl: 120 }); x = await cdn.GET(new Request(r.j.url)); ok(x.status === 200, "nova assinatura após revogação funciona");
  console.log("purge do cache");
  r = await call(cpurge.POST, "/api/cdn/purge", { key, op: "zone" }); ok(r.j.ok && purgeCalls[0].body.tags[0] === `hf-${key}` && purgeCalls[0].body.target === "production" && purgeCalls[0].auth === "Bearer vt" && purgeCalls[0].url.includes("projectIdOrName=prj"), "purge da zona chama a API da Vercel com a tag certa");
  r = await call(cpurge.POST, "/api/cdn/purge", { key, op: "paths", paths: ["/img/logo.png", "sem-barra"] }); ok(r.j.ok && purgeCalls[1].body.tags.length === 1 && purgeCalls[1].body.tags[0] === pathTag(key, "/img/logo.png"), "purge por caminho ignora caminhos inválidos");
  r = await call(cpurge.POST, "/api/cdn/purge", { key, op: "paths", paths: ["x"] }); ok(r.s === 400, "purge sem caminhos válidos = 400");
  r = await call(cpurge.POST, "/api/cdn/purge", { key: "pk_alheio", op: "zone" }); ok(r.s === 404, "purge de site alheio = 404");
  delete process.env.VERCEL_API_TOKEN; r = await call(cpurge.POST, "/api/cdn/purge", { key, op: "zone" }); ok(r.j.ok === false && r.j.note.includes("?v="), "sem token da Vercel: explica a alternativa ?v= (sem fingir sucesso)");

  console.log("WAF: regras");
  const W = (level = 2, off: string[] = []) => ({ mode: "block", level, off }), hit = (q: string, level = 2, path = "/", body = "", ua = "") => inspect({ path, query: q, body, ua }, W(level));
  const attacks: [string, string, number?][] = [["q=1 UNION SELECT user,pass FROM users", "sqli-union"], ["q=' OR 1=1--", "sqli-tautologia"], ["q=1 UNION/**/SELECT 1", "sqli-union"], ["q=1;SELECT pg_sleep(5)", "sqli-tempo"], ["q=1; DROP TABLE users", "sqli-empilhada"], ["q=<script>alert(1)</script>", "xss-script"], ["q=<img src=x onerror=alert(1)>", "xss-evento"], ["q=javascript:alert(1)", "xss-js-url"], ["q=%2e%2e%2f%2e%2e%2fetc%2fpasswd", "caminho-travessia"], ["q=%252e%252e%252fsegredo", "caminho-travessia"], ["q=a; cat notas", "cmd-encadeado"], ["q=$(whoami)", "cmd-substituicao"], ["q=${jndi:ldap://x/a}", "log4shell"], ["q=a%00b", "byte-nulo"], ["file=http://evil.com/x.php", "rfi"], ["q=<b>oi</b>", "xss-angulo", 3], ["q=select nome from clientes", "sqli-palavras", 3]];
  for (const [q, id, lv] of attacks) if (!hit(q, lv ?? 2).includes(id)) ok(false, `WAF não detectou ${id}: ${q}`);
  ok(hit("", 2, "/files/../../etc/passwd").includes("arquivo-sensivel") && inspect({ ua: "sqlmap/1.7" }, W()).includes("scanner") && inspect({ body: '{"c":"<script>x</script>"}' }, W()).includes("xss-script"), `${attacks.length} ataques conhecidos detectados (query, caminho, corpo, User-Agent, URL dupla, comentário SQL)`);
  const benign = ["q=O'Brien", "id=5&page=2&sort=name", "q=rock %26 roll", "q=select a color for the wall", "q=1 union of states", "q=Olá, tudo bem? Preço R$ 10,00", "utm_source=news&id=3&cmd=ls"];
  ok(benign.every((q) => hit(q).length === 0), "textos legítimos não são marcados (apóstrofo, &id=, 'select' em frase, acentos)");
  ok(hit("q=a; cat notas", 1).length === 0 && hit("q=<b>oi</b>", 2).length === 0, "sensibilidade 1 e 2 deixam passar o que só o nível mais alto pega");
  ok(inspect({ query: "q=<script>x</script>" }, W(2, ["xss-script"])).length === 0 && inspect({ query: "q=<script>x</script>" }, { mode: "off", level: 3, off: [] }).length === 0, "exclusão de regra e modo desligado");
  const cw = cleanWaf({ mode: "nuke", level: 9, off: ["xss-script", "inventada"] } as never); ok(cw.mode === "off" && cw.level === 2 && cw.off.length === 1, "configuração inválida volta ao padrão seguro");

  console.log("WAF: integração");
  await call(sit.POST, "/api/sites", { op: "cdn", key, cdn: { on: true, origin: "https://assets.exemplo.com/base", ttl: 3600, signed: false } });
  r = await call(sit.POST, "/api/sites", { op: "waf", key, waf: { mode: "block", level: 1, off: ["xss-evento", "inventada"] } }); ok(r.j.ok && r.j.waf.level === 1 && r.j.waf.off.length === 1, "WAF salvo e validado");
  const iw = (b: object, sec = secret) => call(winspect.POST, "/api/waf/inspect", { siteKey: key, secret: sec, ...b });
  r = await iw({ path: "/", query: "q=1", ip: "198.51.100.5" }, "sk_errada"); ok(r.s === 401, "WAF API: secret errada = 401");
  r = await iw({ path: "/busca", query: "q=sapato&id=3", ua: UA }); ok(r.j.ok && r.j.action === "allow" && r.j.rules.length === 0, "WAF API: requisição limpa passa");
  r = await iw({ path: "/busca", query: "q=1 UNION SELECT 1", ip: "198.51.100.5", ua: UA }); ok(r.j.action === "block" && r.j.rules.includes("sqli-union"), "WAF API: ataque é bloqueado");
  r = await iw({ path: "/c", body: '{"t":"<script>x</script>"}' }); ok(r.j.action === "block" && r.j.rules.includes("xss-script"), "WAF API: corpo enviado é inspecionado");
  r = await iw({ path: "/busca", query: "q=<img src=x onerror=alert(1)>" }); ok(r.j.action === "allow", "WAF API: regra desmarcada (xss-evento) não dispara");
  await call(sit.POST, "/api/sites", { op: "waf", key, waf: { mode: "log", level: 1, off: [] } });
  r = await iw({ path: "/busca", query: "q=1 UNION SELECT 1" }); ok(r.j.action === "allow" && r.j.rules.length === 1 && r.j.mode === "log", "modo 'só registrar' detecta mas não bloqueia");
  r = await call(se.GET, "/api/shield/events?site=" + key, undefined, "GET"); ok(r.j.events.some((e: any) => e.why.includes("waf:sqli-union") && e.act === "block") && r.j.events.some((e: any) => e.why.includes("waf:sqli-union") && e.act === "pass") && !JSON.stringify(r.j).includes("198.51.100.5"), "eventos do WAF aparecem no painel (bloqueio e só-registro), sem IP em texto puro");
  await call(sit.POST, "/api/sites", { op: "waf", key, waf: { mode: "block", level: 1, off: [] } });
  let nOrigin = originLog.length; x = await get("/img/logo.png?q=%3Cscript%3Ealert(1)%3C/script%3E"); ok(x.status === 403 && originLog.length === nOrigin, "CDN: ataque na query é bloqueado ANTES de buscar na origem");
  x = await get("/img/logo.png?v=3&id=7"); ok(x.status === 200, "CDN: requisição legítima continua passando");
  await call(sit.POST, "/api/sites", { op: "waf", key, waf: { mode: "log", level: 1, off: [] } });
  x = await get("/img/logo.png?q=%3Cscript%3Ealert(1)%3C/script%3E"); ok(x.status === 200, "CDN: no modo só-registrar o arquivo é entregue");
  await call(sit.POST, "/api/sites", { op: "waf", key, waf: { mode: "block", level: 1, off: [] } });
  await call(sit.POST, "/api/sites", { op: "shield", key, shield: { mode: "managed", ttl: 900, bic: true, rate: { max: 100, win: 60 }, rules: [] } });
  r = await chk(human, {}, "https://loja.com/?q=../../etc/passwd"); ok(r.j.status === "block", "Escudo: navegação com ataque no endereço é bloqueada na porta de entrada");
  r = await chk(human, {}, "https://loja.com/?q=sapato"); ok(r.j.status === "pass", "Escudo: navegação normal passa");
  await call(sit.POST, "/api/sites", { op: "waf", key, waf: { mode: "off", level: 1, off: [] } });
  r = await chk(human, {}, "https://loja.com/?q=../../etc/passwd"); ok(r.j.status === "pass", "WAF desligado não interfere");

  console.log("painel e privacidade");
  r = await call(dash.GET, "/api/dashboard", undefined, "GET"); const dd = r.j.sites[0], today = dd.days.at(-1);
  ok(today.cdn >= 8 && today.cdnerr >= 2 && today.waf >= 6 && dd.domains.length === 2 && dd.domains[0].ok === true && dd.waf.mode === "off" && dd.shield.mode === "managed" && !JSON.stringify(r.j).includes(secret), `estatísticas reais (cdn=${today.cdn}, erros=${today.cdnerr}, waf=${today.waf}); domínios, escudo e WAF no painel; sem segredos`);
  await call(sit.POST, "/api/sites", { op: "domain-remove", key, host: "exemplo.com" }); r = await call(dash.GET, "/api/dashboard", undefined, "GET"); ok(r.j.sites[0].cdn.on === false, "remover o domínio verificado desliga o CDN");
  const big2 = { x: "dado-".repeat(2500), n: 42 }; await putDoc("u1", "t", big2); ok((await getDoc<typeof big2>("u1", "t"))?.x === big2.x, "chunks cifrados: documento grande volta idêntico");
  const fs = await import("fs"), path = await import("path");
  const dump = SB ? [...DB.entries()].map(([k, v]) => k + v).join("") : fs.readFileSync(path.join(process.cwd(), ".data/kv.json"), "utf8");
  ok(!/a@empresa|senha-forte|loja\.com|exemplo\.com|pk_|Loja|assets\./.test(dump) && [...(SB ? DB.keys() : Object.keys(JSON.parse(dump)))].every((k) => /^[0-9a-f]{64}$/.test(k)), "banco: nada em texto puro e todas as chaves são hashes");
  r = await call(dash.GET, "/api/dashboard", undefined, "GET", { cookie: "" }, false); ok(r.s === 401, "dashboard sem sessão = 401");
  console.log(fails ? `\n${fails} FALHA(S)` : "\nTUDO OK"); process.exit(fails ? 1 : 0);
})();
