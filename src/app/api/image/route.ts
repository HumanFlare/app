import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { open, seal } from "@/lib/hf/crypto";
import { consume, ip, rateLimit } from "@/lib/hf/guard";

export async function POST(req: Request) {
  if (!rateLimit(`i:${ip(req)}`, 10)) return NextResponse.json({ ok: false }, { status: 429 });
  const b = (await req.json().catch(() => null)) as { ticket?: string; picks?: number[] } | null;
  const t = b?.ticket ? open<{ site: string; correct: number[]; jti: string }>(b.ticket) : null;
  if (!t || !Array.isArray(b?.picks) || !consume(t.jti)) return NextResponse.json({ ok: false });
  const picks = [...new Set(b!.picks)].sort();
  const ok = picks.length === t.correct.length && picks.every((v, i) => v === t.correct[i]);
  if (!ok) return NextResponse.json({ ok: false });
  return NextResponse.json({ ok: true, token: seal({ kind: "pass", site: t.site, jti: randomUUID() }, 120) });
}
