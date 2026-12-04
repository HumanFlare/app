import { NextResponse } from "next/server";
import { open, safeEq, sha256 } from "@/lib/hf/crypto";
import { consume, ip, rateLimit } from "@/lib/hf/guard";
import { getSite } from "@/lib/hf/sites";

/** BACKEND do cliente troca o code por { id, email }. Exige a chave secreta do site. */
export async function POST(req: Request) {
  try {
    if (!(await rateLimit(`x:${ip(req)}`, 60))) return NextResponse.json({ ok: false }, { status: 429 });
    const b = (await req.json().catch(() => null)) as { siteKey?: string; secret?: string; code?: string } | null;
    const site = await getSite(b?.siteKey);
    if (!site || !site.secretHash || typeof b?.secret !== "string" || !safeEq(sha256(b.secret), site.secretHash)) return NextResponse.json({ ok: false });
    const c = typeof b.code === "string" ? open<{ kind: string; site: string; id: string; email: string; jti: string }>(b.code) : null;
    if (!c || c.kind !== "code" || c.site !== site.key || !(await consume(c.jti))) return NextResponse.json({ ok: false });
    return NextResponse.json({ ok: true, user: { id: c.id, email: c.email } });
  } catch (e) {
    console.error("[humanflare] /api/login/exchange", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
