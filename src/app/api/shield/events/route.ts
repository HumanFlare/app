import { NextResponse } from "next/server";
import { getSession } from "@/lib/hf/auth";
import { readEvents } from "@/lib/hf/events";
import { kv } from "@/lib/hf/store";

const top = (xs: string[]) => Object.entries(xs.reduce<Record<string, number>>((m, x) => ((m[x] = (m[x] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 5);

export async function GET(req: Request) {
  const s = getSession(req), key = new URL(req.url).searchParams.get("site") ?? "";
  if (!s) return NextResponse.json({ error: "auth" }, { status: 401 });
  try {
    const list = (await kv.get<string[]>(`user:${s.uid}:sites`)) ?? [];
    if (!list.includes(key)) return NextResponse.json({ error: "not_found" }, { status: 404 });
    const ev = await readEvents(key);
    return NextResponse.json({ events: ev.slice(0, 50), reasons: top(ev.flatMap((e) => e.why.map((w) => w.split(":")[0]))), countries: top(ev.map((e) => e.cc || "?")) });
  } catch (e) {
    console.error("[humanflare] /api/shield/events", e);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
