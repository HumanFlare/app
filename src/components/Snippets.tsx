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
