import { NextResponse } from "next/server";
import { open, safeEq, sha256 } from "@/lib/hf/crypto";
import { consume, ip, rateLimit } from "@/lib/hf/guard";
import { getSite } from "@/lib/hf/sites";
import { clearanceJwt } from "@/lib/hf/gate";

/** O servidor do cliente troca o ?hf_code por uma credencial (cookie hf_clearance). Exige a chave secreta. */
export async function POST(req: Request) {
  try {
    if (!(await rateLimit(`se:${ip(req)}`, 60))) return NextResponse.json({ ok: false }, { status: 429 });
    const b = (await req.json().catch(() => null)) as { siteKey?: string; secret?: string; code?: string } | null;
    const site = await getSite(b?.siteKey);
    if (!site || !site.secretHash || typeof b?.secret !== "string" || !safeEq(sha256(b.secret), site.secretHash)) return NextResponse.json({ ok: false });
    const c = typeof b.code === "string" ? open<{ kind: string; site: string; jti: string; rid: string; r: number; b: string }>(b.code) : null;
    if (!c || c.kind !== "shield" || c.site !== site.key || !(await consume(c.jti))) return NextResponse.json({ ok: false });
    const ttl = site.shield?.ttl ?? 1800;
    return NextResponse.json({ ok: true, clearance: clearanceJwt(b.secret, { sub: site.key, rid: c.rid, r: c.r, b: c.b }, ttl), ttl, ray: c.rid, risk: c.r });
  } catch (e) {
    console.error("[humanflare] /api/shield/exchange", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
