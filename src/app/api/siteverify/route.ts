import { NextResponse } from "next/server";
import { open, safeEq, sha256 } from "@/lib/hf/crypto";
import { getSite } from "@/lib/hf/sites";
import { consume, ip, rateLimit } from "@/lib/hf/guard";
import type { PassToken } from "@/lib/hf/types";

/** Chamado pelo BACKEND do site do cliente: { siteKey, secret, token } */
export async function POST(req: Request) {
  if (!rateLimit(`v:${ip(req)}`, 60)) return NextResponse.json({ success: false }, { status: 429 });
  const b = (await req.json().catch(() => null)) as { siteKey?: string; secret?: string; token?: string } | null;
  const site = getSite(b?.siteKey);
  if (!site || !b?.secret || !safeEq(sha256(b.secret), site.secretHash)) return NextResponse.json({ success: false });
  const t = b.token ? open<PassToken>(b.token) : null;
  const ok = !!t && t.kind === "pass" && t.site === site.key && consume(t.jti);
  return NextResponse.json({ success: ok });
}
