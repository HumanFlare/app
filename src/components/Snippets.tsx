"use client";
import { useState } from "react";

export const snippets = (key: string, base: string): Record<string, string> => ({
  HTML: `<!-- 1. Onde o widget deve aparecer (dentro do seu <form>) -->
<div id="humanflare" data-sitekey="${key}"></div>
<script src="${base}/humanflare.js" defer></script>
<!-- O formulário passa a enviar o campo "humanflare-token". -->`,
  JavaScript: `// 2. No seu backend (Node 18+). A chave secreta fica só no servidor, no .env.
const resposta = await fetch("${base}/api/siteverify", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    siteKey: "${key}",
    secret: process.env.HUMANFLARE_SECRET_KEY,
    token: req.body["humanflare-token"],
  }),
});
const { success } = await resposta.json();
if (!success) return res.status(403).send("Verificação falhou");`,
  TypeScript: `// 2. No seu backend. Retorna true somente se o token for válido e ainda não usado.
export async function verificarHumano(token: string): Promise<boolean> {
  const r = await fetch("${base}/api/siteverify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ siteKey: "${key}", secret: process.env.HUMANFLARE_SECRET_KEY, token }),
  });
  const j = (await r.json()) as { success: boolean };
  return j.success;
}`,
  "C++": String.raw`// 2. Backend em C++ (libcurl). Compile com: g++ app.cpp -lcurl
#include <curl/curl.h>
#include <cstdlib>
#include <string>

static size_t sink(char* p, size_t s, size_t n, void* u) { static_cast<std::string*>(u)->append(p, s * n); return s * n; }

bool humanflare_verify(const std::string& token) {
  const char* sk = std::getenv("HUMANFLARE_SECRET_KEY");
  if (!sk) return false;
  std::string body = std::string("{\"siteKey\":\"${key}\",\"secret\":\"") + sk + "\",\"token\":\"" + token + "\"}", resp;
  CURL* c = curl_easy_init();
  if (!c) return false;
  curl_slist* h = curl_slist_append(nullptr, "content-type: application/json");
  curl_easy_setopt(c, CURLOPT_URL, "${base}/api/siteverify");
  curl_easy_setopt(c, CURLOPT_HTTPHEADER, h);
  curl_easy_setopt(c, CURLOPT_POSTFIELDS, body.c_str());
  curl_easy_setopt(c, CURLOPT_WRITEFUNCTION, sink);
  curl_easy_setopt(c, CURLOPT_WRITEDATA, &resp);
  bool ok = curl_easy_perform(c) == CURLE_OK && resp.find("\"success\":true") != std::string::npos;
  curl_slist_free_all(h); curl_easy_cleanup(c);
  return ok;
}`,
  WAF: `// No seu backend ou middleware: pergunte ao Humanflare antes de processar a requisição (Node 18+)
const r = await fetch("${base}/api/waf/inspect", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    siteKey: "${key}",
    secret: process.env.HUMANFLARE_SECRET_KEY,
    path: req.path,
    query: req.url.split("?")[1] ?? "",
    body: JSON.stringify(req.body ?? {}).slice(0, 8000),
    ua: req.get("user-agent"),
    ip: req.ip,
  }),
});
const { action, rules } = await r.json(); // rules: ids das regras que casaram
if (action === "block") return res.status(403).send("Bloqueado");`,
  "CDN assinada": `// No seu backend: gere uma URL privada com prazo (Node 18+). A chave secreta fica só no servidor.
const r = await fetch("${base}/api/cdn/sign", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ siteKey: "${key}", secret: process.env.HUMANFLARE_SECRET_KEY, path: "/privado/relatorio.pdf", ttl: 600 }),
});
const { url } = await r.json(); // vale por 600 s; o cache da borda nunca dura mais que isso

// Arquivos públicos (sem assinatura) ficam em:
// ${base}/cdn/${key}/caminho/do/arquivo.png`,
  "Escudo Next.js": `// middleware.ts: verificação automática ao entrar no site (modo "Sob ataque" do Humanflare).
// Quem não tem a credencial vai para a página de verificação e volta com ?hf_code=...
import { NextRequest, NextResponse } from "next/server";
const BASE = "${base}", KEY = "${key}", SECRET = process.env.HUMANFLARE_SECRET_KEY!;
const b64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const enc = new TextEncoder();
async function valida(jwt: string | undefined, ua: string) {
  const [h, p, s] = (jwt ?? "").split(".");
  if (!s) return false;
  const k = await crypto.subtle.importKey("raw", enc.encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  if (!(await crypto.subtle.verify("HMAC", k, b64(s), enc.encode(h + "." + p)))) return false;
  const c = JSON.parse(new TextDecoder().decode(b64(p)));
  const bind = [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(ua)))].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 16);
  return c.sub === KEY && c.exp > Date.now() / 1000 && c.b === bind; // c.r = nota de risco (0 humano, 1 robô)
}
export async function middleware(req: NextRequest) {
  const ua = req.headers.get("user-agent") ?? "";
  if (await valida(req.cookies.get("hf_clearance")?.value, ua)) return NextResponse.next();
  const code = req.nextUrl.searchParams.get("hf_code");
  if (code) {
    const r = await fetch(BASE + "/api/shield/exchange", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ siteKey: KEY, secret: SECRET, code }) }).then((x) => x.json()).catch(() => null);
    if (r?.ok) {
      const url = req.nextUrl.clone(); url.searchParams.delete("hf_code");
      const res = NextResponse.redirect(url);
      res.cookies.set("hf_clearance", r.clearance, { httpOnly: true, secure: true, sameSite: "lax", maxAge: r.ttl, path: "/" });
      return res;
    }
  }
  return NextResponse.redirect(BASE + "/shield/" + KEY + "?ret=" + encodeURIComponent(req.nextUrl.toString()));
}
export const config = { matcher: ["/((?!_next/|favicon.ico|robots.txt).*)"] };`,
  "Escudo Express": `// humanflareShield.js: use com app.use(require("./humanflareShield"))  (Node 18+)
const crypto = require("crypto");
const BASE = "${base}", KEY = "${key}", SECRET = process.env.HUMANFLARE_SECRET_KEY;
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 16);
function valida(jwt, ua) {
  const [h, p, s] = String(jwt || "").split(".");
  if (!s) return false;
  const esperado = crypto.createHmac("sha256", SECRET).update(h + "." + p).digest("base64url");
  if (esperado.length !== s.length || !crypto.timingSafeEqual(Buffer.from(esperado), Buffer.from(s))) return false;
  const c = JSON.parse(Buffer.from(p, "base64url").toString());
  return c.sub === KEY && c.exp > Date.now() / 1000 && c.b === sha(ua);
}
module.exports = async function humanflareShield(req, res, next) {
  const ua = req.get("user-agent") || "";
  const m = (req.headers.cookie || "").match(/(?:^|; )hf_clearance=([^;]+)/);
  if (m && valida(m[1], ua)) return next();
  const url = new URL(req.protocol + "://" + req.get("host") + req.originalUrl);
  const code = url.searchParams.get("hf_code");
  if (code) {
    const r = await fetch(BASE + "/api/shield/exchange", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ siteKey: KEY, secret: SECRET, code }) }).then((x) => x.json()).catch(() => null);
    if (r && r.ok) {
      url.searchParams.delete("hf_code");
      res.cookie("hf_clearance", r.clearance, { httpOnly: true, secure: true, sameSite: "lax", maxAge: r.ttl * 1000 });
      return res.redirect(url.toString());
    }
  }
  res.redirect(BASE + "/shield/" + KEY + "?ret=" + encodeURIComponent(url.toString()));
};`,
  "Escudo C++": String.raw`// Valida o cookie hf_clearance (JWT HS256) no seu servidor C++. Compile com: g++ app.cpp -lcrypto
// Se for inválido ou ausente, redirecione para ${base}/shield/${key}?ret=<url-atual>
#include <openssl/crypto.h>
#include <openssl/hmac.h>
#include <cstdlib>
#include <ctime>
#include <string>

static std::string b64url(const unsigned char* d, size_t n) {
  static const char* t = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  std::string o;
  for (size_t i = 0; i < n; i += 3) {
    unsigned v = d[i] << 16 | (i + 1 < n ? d[i + 1] << 8 : 0) | (i + 2 < n ? d[i + 2] : 0);
    o += t[v >> 18 & 63]; o += t[v >> 12 & 63];
    if (i + 1 < n) o += t[v >> 6 & 63];
    if (i + 2 < n) o += t[v & 63];
  }
  return o;
}
static std::string unb64url(const std::string& s) {
  std::string o; int v = 0, bits = -8;
  for (char c : s) {
    int x = (c >= 'A' && c <= 'Z') ? c - 'A' : (c >= 'a' && c <= 'z') ? c - 'a' + 26 : (c >= '0' && c <= '9') ? c - '0' + 52 : c == '-' ? 62 : c == '_' ? 63 : -1;
    if (x < 0) continue;
    v = (v << 6) | x; bits += 6;
    if (bits >= 0) { o += char((v >> bits) & 255); bits -= 8; }
  }
  return o;
}
bool humanflare_clearance_valid(const std::string& jwt, const std::string& secret) {
  size_t a = jwt.find('.'), b = jwt.find('.', a + 1);
  if (a == std::string::npos || b == std::string::npos) return false;
  unsigned char mac[32]; unsigned len = 0;
  std::string signed_part = jwt.substr(0, b);
  HMAC(EVP_sha256(), secret.data(), (int)secret.size(), (const unsigned char*)signed_part.data(), signed_part.size(), mac, &len);
  std::string expected = b64url(mac, len), got = jwt.substr(b + 1);
  if (expected.size() != got.size() || CRYPTO_memcmp(expected.data(), got.data(), got.size()) != 0) return false;
  std::string payload = unb64url(jwt.substr(a + 1, b - a - 1));
  size_t k = payload.find(""exp":");
  return k != std::string::npos && std::atol(payload.c_str() + k + 6) > std::time(nullptr);
}`,
  "Login hospedado": `// O Humanflare faz o login para você (e-mail e senha, e Google se você configurar).
// 1. Envie a pessoa para a página hospedada:
${base}/login/${key}

// 2. Ela volta para o seu endereço de retorno com ?code=... Troque o code no backend:
const r = await fetch("${base}/api/login/exchange", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ siteKey: "${key}", secret: process.env.HUMANFLARE_SECRET_KEY, code: req.query.code }),
});
const { ok, user } = await r.json(); // user.id é um hash estável por site; user.email
if (!ok) return res.status(401).end();`,
});

export default function Snippets({ siteKey, base }: { siteKey: string; base: string }) {
  const all = snippets(siteKey, base), tabs = Object.keys(all);
  const [t, setT] = useState(tabs[0]);
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(all[t]); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* sem permissão */ } };
  return (
    <div className="code">
      <div className="code-bar" role="tablist">
        {tabs.map((x) => (<button key={x} role="tab" aria-selected={x === t} className={x === t ? "on" : ""} onClick={() => setT(x)}>{x}</button>))}
        <button className="copy" onClick={copy}>{copied ? "Copiado" : "Copiar"}</button>
      </div>
      <pre key={t}>{all[t]}</pre>
    </div>
  );
}
