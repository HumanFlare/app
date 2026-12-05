import { NextResponse } from "next/server";
import { getSession } from "@/lib/hf/auth";
import { kv } from "@/lib/hf/store";
import { cleanPath } from "@/lib/hf/cdn-config";
import { pathTag, purgeTags, zoneTag } from "@/lib/hf/cdn-server";

export async function POST(req: Request) {
  const s = getSession(req);
  if (!s) return NextResponse.json({ ok: false, error: "Sessão expirada." }, { status: 401 });
  try {
    const b = (await req.json().catch(() => null)) as { key?: string; op?: string; paths?: string[] } | null, key = String(b?.key ?? "");
    if (!((await kv.get<string[]>(`user:${s.uid}:sites`)) ?? []).includes(key)) return NextResponse.json({ ok: false, error: "Site não encontrado." }, { status: 404 });
    const tags = b?.op === "paths" ? (Array.isArray(b.paths) ? b.paths : []).slice(0, 20).map(cleanPath).filter((p): p is string => !!p).map((p) => pathTag(key, p)) : [zoneTag(key)];
    if (!tags.length) return NextResponse.json({ ok: false, error: "Informe caminhos válidos que começam com /." }, { status: 400 });
    return NextResponse.json(await purgeTags(tags));
  } catch (e) {
    console.error("[humanflare] /api/cdn/purge", e);
    return NextResponse.json({ ok: false, error: "Não foi possível limpar agora." }, { status: 500 });
  }
}
