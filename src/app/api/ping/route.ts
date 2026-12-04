import { NextResponse } from "next/server";
import { getPing } from "@/lib/hf/auth";
import { dbMode, kv } from "@/lib/hf/store";

/** Escreve e lê no banco: gera atividade real para o Supabase não pausar por inatividade. */
export async function GET(req: Request) {
  if (!getPing(req)) return NextResponse.json({ ok: false }, { status: 401 });
  try {
    const t0 = Date.now(), prev = await kv.get<{ at: number; n: number }>("ping:last");
    const n = (prev?.n ?? 0) + 1;
    await kv.set("ping:last", { at: t0, n });
    const back = await kv.get<{ at: number; n: number }>("ping:last");
    return NextResponse.json({ ok: back?.at === t0, at: t0, previous: prev?.at ?? null, count: n, ms: Date.now() - t0, db: dbMode }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("[humanflare] /api/ping", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
