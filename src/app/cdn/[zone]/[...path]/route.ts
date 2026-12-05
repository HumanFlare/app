import { getSite, track } from "@/lib/hf/sites";
import { coveredBy, hostOf, ttlFor } from "@/lib/hf/cdn-config";
import { assertPublicHost, pathTag, verifySig, zoneTag } from "@/lib/hf/cdn-server";
import { ip, rateLimit } from "@/lib/hf/guard";
import { wafHits } from "@/lib/hf/waf";
import { wafEvent } from "@/lib/hf/gate";

const KEEP = ["content-type", "etag", "last-modified", "content-disposition", "content-language"];
const fail = (s: number, m: string) => new Response(m, { status: s, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });

/** Serve arquivos da origem do cliente com regras de cache. O conteúdo é transmitido em streaming (sem o teto de 4,5 MB do modo bufferizado). */
async function serve(req: Request): Promise<Response> {
  let zone = "";
  try {
    const u = new URL(req.url), segs = u.pathname.split("/").slice(2);
    zone = segs[0] ?? "";
    const rel: string[] = [];
    for (const s of segs.slice(1)) {
      let d = s; try { d = decodeURIComponent(s); } catch { return fail(400, "Caminho inválido."); }
      if (!d || d === "." || d === ".." || /[/\\\u0000-\u001f]/.test(d)) return fail(400, "Caminho inválido.");
      rel.push(d);
    }
    if (!rel.length) return fail(404, "Arquivo não informado.");
    const site = await getSite(zone), c = site?.cdn;
    if (!site || !c?.on || !c.origin) return fail(404, "Zona não encontrada.");
    const path = "/" + rel.join("/"), now = Math.floor(Date.now() / 1000);
    let life = Infinity;
    if (c.signed) {
      const exp = Number(u.searchParams.get("hf_exp")), sig = u.searchParams.get("hf_sig") ?? "";
      if (!Number.isFinite(exp) || exp <= now || exp - now > 7 * 86400 || !verifySig(zone, path, exp, c.epoch, sig)) return fail(403, "URL assinada inválida ou expirada.");
      life = exp - now;
    }
    if (!(await rateLimit(`cdn:${zone}:${ip(req)}`, 600))) return fail(429, "Muitas requisições.");
    const host = hostOf(c.origin);
    if (!coveredBy(host, (site.domains ?? []).filter((x) => x.ok).map((x) => x.host))) return fail(403, "O domínio da origem não está verificado.");
    try { await assertPublicHost(host); } catch { await track(zone, "cdnerr"); return fail(403, "A origem aponta para um endereço não permitido."); }

    const target = new URL(c.origin + "/" + rel.map(encodeURIComponent).join("/"));
    u.searchParams.delete("hf_exp"); u.searchParams.delete("hf_sig"); target.search = u.searchParams.toString();
    const hits = wafHits(site.waf, { path, query: target.search.slice(1), ua: req.headers.get("user-agent") ?? "" });
    if (hits.length) {
      const block = site.waf?.mode === "block";
      await wafEvent(req, zone, { path, act: block ? "block" : "pass", why: hits });
      if (block) return fail(403, "Requisição bloqueada pelo WAF.");
    }
    const up = await fetch(target, { method: req.method, redirect: "manual", headers: { "user-agent": "Humanflare-CDN/1.0", accept: req.headers.get("accept") ?? "*/*", "accept-encoding": "identity" }, signal: AbortSignal.timeout(15_000) });
    await track(zone, up.status >= 500 || (up.status >= 300 && up.status < 400) ? "cdnerr" : "cdn");
    if (up.status >= 300 && up.status < 400) return fail(502, "A origem respondeu com redirecionamento, que o CDN não segue.");
    if (up.status >= 500) return fail(502, "A origem falhou.");

    const h = new Headers();
    for (const k of KEEP) { const v = up.headers.get(k); if (v) h.set(k, v); } // content-encoding e content-length ficam de fora de propósito
    h.set("x-content-type-options", "nosniff"); h.set("content-security-policy", "sandbox"); h.set("cross-origin-resource-policy", "cross-origin");
    if (c.cors === "*") h.set("access-control-allow-origin", "*");
    const oc = (up.headers.get("cache-control") ?? "").toLowerCase(), s = Math.min(ttlFor(c, path), life);
    if (up.status === 200 && s > 0 && !/no-store|private/.test(oc) && !up.headers.has("set-cookie")) {
      h.set("cache-control", `public, max-age=${Math.min(s, 300)}`);
      h.set("vercel-cdn-cache-control", `public, s-maxage=${s}, stale-while-revalidate=${Math.min(Math.floor(s / 10), 3600)}`);
      h.set("vercel-cache-tag", `${zoneTag(zone)},${pathTag(zone, path)}`);
      h.set("x-humanflare-cache", "MISS");
    } else { h.set("cache-control", "no-store"); h.set("x-humanflare-cache", "BYPASS"); }
    return new Response(req.method === "HEAD" ? null : up.body, { status: up.status, headers: h });
  } catch (e) {
    console.error("[humanflare] /cdn", zone, e);
    return fail(502, "Não foi possível buscar o arquivo agora.");
  }
}
export const GET = serve;
export const HEAD = serve;
