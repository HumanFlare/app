import { NextResponse } from "next/server";
import { safeEq, sha256 } from "@/lib/hf/crypto";
import { getSite } from "@/lib/hf/sites";
import { cleanPath } from "@/lib/hf/cdn-config";
import { signPath } from "@/lib/hf/cdn-server";
import { ip, rateLimit } from "@/lib/hf/guard";

/** O BACKEND do cliente pede uma URL assinada (com prazo) para um arquivo. Exige a chave secreta do site. */
export async function POST(req: Request) {
  try {
    if (!(await rateLimit(`cs:${ip(req)}`, 120))) return NextResponse.json({ ok: false }, { status: 429 });
    const b = (await req.json().catch(() => null)) as { siteKey?: string; secret?: string; path?: string; ttl?: number } | null;
    const site = await getSite(b?.siteKey), path = cleanPath(b?.path);
    if (!site || !site.secretHash || typeof b?.secret !== "string" || !safeEq(sha256(b.secret), site.secretHash)) return NextResponse.json({ ok: false }, { status: 401 });
    if (!site.cdn?.on || !path) return NextResponse.json({ ok: false, error: "CDN desativado ou caminho inválido." }, { status: 400 });
    const ttl = Math.min(604800, Math.max(60, Math.round(Number(b.ttl) || 600))), exp = Math.floor(Date.now() / 1000) + ttl;
    const url = new URL(`/cdn/${site.key}${path.split("/").map(encodeURIComponent).join("/")}`, new URL(req.url).origin);
    url.searchParams.set("hf_exp", String(exp)); url.searchParams.set("hf_sig", signPath(site.key, path, exp, site.cdn.epoch));
    return NextResponse.json({ ok: true, url: url.toString(), exp });
  } catch (e) {
    console.error("[humanflare] /api/cdn/sign", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
