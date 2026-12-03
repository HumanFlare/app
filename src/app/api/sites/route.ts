import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { sha256 } from "@/lib/hf/crypto";
import { getSession } from "@/lib/hf/auth";
import { kv } from "@/lib/hf/store";
import { cleanPreset, DEFAULT_PRESET } from "@/lib/hf/preset";
import type { Site } from "@/lib/hf/sites";

const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

function origin(v: unknown): string | null {
  try {
    const u = new URL(String(v).includes("://") ? String(v) : `https://${v}`);
    const local = u.hostname === "localhost" || u.hostname === "127.0.0.1";
    return u.protocol === "https:" || (local && u.protocol === "http:") ? u.origin : null;
  } catch { return null; }
}

export async function POST(req: Request) {
  try {
    const s = getSession(req);
    if (!s) return fail("Sessão expirada.", 401);
    const b = (await req.json().catch(() => null)) as { op?: string; key?: string; name?: string; origin?: string; preset?: object } | null;
    if (!b) return fail("Requisição inválida.");
    const listKey = `user:${s.uid}:sites`;
    const list = (await kv.get<string[]>(listKey)) ?? [];
    await kv.set(`arch:${s.uid}`, null); // força novo backup criptografado no próximo carregamento

    if (b.op === "create") {
      const name = String(b.name ?? "").replace(/[<>]/g, "").trim().slice(0, 60), o = origin(b.origin);
      if (!name) return fail("Dê um nome ao site.");
      if (!o) return fail("Informe um domínio válido (https://exemplo.com).");
      if (list.length >= 10) return fail("Limite de 10 sites por conta.");
      const key = `pk_${randomBytes(12).toString("hex")}`, secret = `sk_${randomBytes(24).toString("base64url")}`;
      const site: Site = { key, uid: s.uid, name, secretHash: sha256(secret), origins: [o], preset: DEFAULT_PRESET, created: Date.now() };
      await kv.set(`site:${key}`, site);
      await kv.set(listKey, [...list, key]);
      return NextResponse.json({ ok: true, key, secret }); // a chave secreta só aparece agora
    }
    const key = String(b.key ?? "");
    const site = list.includes(key) ? await kv.get<Site>(`site:${key}`) : null;
    if (!site || site.uid !== s.uid) return fail("Site não encontrado.", 404);

    if (b.op === "preset") { site.preset = cleanPreset(b.preset as never); await kv.set(`site:${key}`, site); return NextResponse.json({ ok: true, preset: site.preset }); }
    if (b.op === "origin") {
      const o = origin(b.origin);
      if (!o) return fail("Informe um domínio válido.");
      site.origins = [...new Set([...site.origins, o])].slice(0, 10);
      await kv.set(`site:${key}`, site);
      return NextResponse.json({ ok: true });
    }
    if (b.op === "delete") { await kv.set(`site:${key}`, null); await kv.set(listKey, list.filter((k) => k !== key)); return NextResponse.json({ ok: true }); }
    return fail("Operação inválida.");
  } catch (e) {
    console.error("[humanflare] /api/sites", e);
    return fail("Não foi possível salvar agora.", 500);
  }
}
