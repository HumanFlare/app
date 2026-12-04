import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { open, seal } from "@/lib/hf/crypto";
import { consume, ip, rateLimit } from "@/lib/hf/guard";
import { track } from "@/lib/hf/sites";

export async function POST(req: Request) {
  try {
    if (!(await rateLimit(`i:${ip(req)}`, 10))) return NextResponse.json({ ok: false }, { status: 429 });
    const b = (await req.json().catch(() => null)) as { ticket?: string; picks?: number[] } | null;
    const t = typeof b?.ticket === "string" ? open<{ site: string; correct: number[]; jti: string }>(b.ticket) : null;
    if (!t || !Array.isArray(b?.picks) || !(await consume(t.jti))) return NextResponse.json({ ok: false });
    const picks = [...new Set(b!.picks.filter((n) => Number.isInteger(n)))].sort((x, y) => x - y);
    const ok = picks.length === t.correct.length && picks.every((v, i) => v === t.correct[i]);
    if (!ok) return NextResponse.json({ ok: false });
    await track(t.site, "solved");
    return NextResponse.json({ ok: true, token: seal({ kind: "pass", site: t.site, jti: randomUUID() }, 120) });
  } catch (e) {
    console.error("[humanflare] /api/image", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
