import { NextResponse } from "next/server";
import { open, safeEq, sha256 } from "@/lib/hf/crypto";
import { getSite } from "@/lib/hf/sites";
import { consume, ip, rateLimit } from "@/lib/hf/guard";
import type { PassToken } from "@/lib/hf/types";

/** Chamado pelo BACKEND do site do cliente: { siteKey, secret, token } */
export async function POST(req: Request) {
  try {
    if (!(await rateLimit(`v:${ip(req)}`, 60))) return NextResponse.json({ success: false }, { status: 429 });
    const b = (await req.json().catch(() => null)) as { siteKey?: string; secret?: string; token?: string } | null;
    const site = await getSite(b?.siteKey);
    if (!site || !site.secretHash || typeof b?.secret !== "string" || !safeEq(sha256(b.secret), site.secretHash)) return NextResponse.json({ success: false });
    const t = typeof b.token === "string" ? open<PassToken>(b.token) : null;
    return NextResponse.json({ success: !!t && t.kind === "pass" && t.site === site.key && (await consume(t.jti)) });
  } catch (e) {
    console.error("[humanflare] /api/siteverify", e);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
