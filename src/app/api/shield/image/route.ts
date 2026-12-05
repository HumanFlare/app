import { NextResponse } from "next/server";
import { open } from "@/lib/hf/crypto";
import { consume, ip, rateLimit } from "@/lib/hf/guard";
import { getSite, track } from "@/lib/hf/sites";
import { country, shieldCode, withCode } from "@/lib/hf/gate";
import { logEvent } from "@/lib/hf/events";

type T = { site: string; correct: number[]; jti: string; ret: string; rid: string; risk: number; bind: string };

export async function POST(req: Request) {
  try {
    if (!(await rateLimit(`si:${ip(req)}`, 10))) return NextResponse.json({ ok: false }, { status: 429 });
    const b = (await req.json().catch(() => null)) as { ticket?: string; picks?: number[] } | null;
    const t = typeof b?.ticket === "string" ? open<T>(b.ticket) : null;
    if (!t || !t.ret || !Array.isArray(b?.picks) || !(await consume(t.jti))) return NextResponse.json({ ok: false });
    const picks = [...new Set(b!.picks.filter((n) => Number.isInteger(n)))].sort((x, y) => x - y);
    if (picks.length !== t.correct.length || !picks.every((v, i) => v === t.correct[i])) return NextResponse.json({ ok: false });
    const site = await getSite(t.site);
    if (!site) return NextResponse.json({ ok: false });
    await Promise.all([track(site.key, "solved"), logEvent(site.key, { ray: t.rid, act: "solved", why: ["desafio_de_imagens_resolvido"], cc: country(req), path: new URL(t.ret).pathname, ip: ip(req), ua: req.headers.get("user-agent") ?? "" })]);
    return NextResponse.json({ ok: true, redirect: withCode(t.ret, shieldCode(site.key, t.rid, t.risk, t.bind)) });
  } catch (e) {
    console.error("[humanflare] /api/shield/image", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
