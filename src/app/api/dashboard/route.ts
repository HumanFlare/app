import { NextResponse } from "next/server";
import { emailOf, getSession, type Acct } from "@/lib/hf/auth";
import { blobMode, kv, putDoc } from "@/lib/hf/store";
import { stats, type Site } from "@/lib/hf/sites";
import type { Level } from "@/lib/hf/score";

type Out = { key: string; name: string; origins: string[]; preset: Site["preset"]; created: number; level: Level; login: { on: boolean; redirect: string; google: boolean }; days: Awaited<ReturnType<typeof stats>> };

/** Backup criptografado (AES-256-GCM) em chunks. No máximo 1x por hora, ou logo após uma alteração. */
async function archive(uid: string, sites: Out[]) {
  const meta = await kv.get<{ at: number }>(`arch:${uid}`);
  if (meta && Date.now() - meta.at < 3_600_000) return { at: meta.at, mode: blobMode };
  if (!sites.length) return { at: 0, mode: blobMode };
  try {
    const at = Date.now();
    await putDoc(uid, "dashboard", { at, sites: sites.map(({ key, name, origins, preset, level, login, days }) => ({ key, name, origins, preset, level, login, days })) });
    await kv.set(`arch:${uid}`, { at });
    return { at, mode: blobMode };
  } catch (e) {
    console.error("[humanflare] backup", e);
    return { at: 0, mode: "erro" };
  }
}

export async function GET(req: Request) {
  try {
    const s = getSession(req);
    const a = s ? await kv.get<Acct>(`acct:${s.uid}`) : null;
    if (!s || !a) return NextResponse.json({ error: "auth" }, { status: 401 });
    const keys = (await kv.get<string[]>(`user:${s.uid}:sites`)) ?? [];
    const found = (await Promise.all(keys.map((k) => kv.get<Site>(`site:${k}`)))).filter((x): x is Site => !!x && x.uid === s.uid);
    const sites: Out[] = await Promise.all(found.map(async (x) => ({ key: x.key, name: x.name, origins: x.origins, preset: x.preset, created: x.created, level: x.level ?? "balanced", login: { on: !!x.login?.on, redirect: x.login?.redirect ?? "", google: !!(x.login?.gid && x.login.gsec) }, days: await stats(x.key) })));
    return NextResponse.json({ email: emailOf(a), sites, backup: await archive(s.uid, sites) });
  } catch (e) {
    console.error("[humanflare] /api/dashboard", e);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
