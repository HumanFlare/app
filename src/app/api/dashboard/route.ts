import { NextResponse } from "next/server";
import { emailOf, getSession, type Acct } from "@/lib/hf/auth";
import { blobMode, kv, putDoc } from "@/lib/hf/store";
import { stats, type Site } from "@/lib/hf/sites";
import type { Level } from "@/lib/hf/score";
import { DEFAULT_SHIELD, type Shield } from "@/lib/hf/shield";
import { cleanPreset } from "@/lib/hf/preset";
import { DEFAULT_CDN, type Cdn } from "@/lib/hf/cdn-config";
import { DEFAULT_WAF, type Waf } from "@/lib/hf/waf";
import { domainToken, txtName } from "@/lib/hf/domains";

type Out = { key: string; name: string; origins: string[]; preset: Site["preset"]; created: number; level: Level; shield: Shield; waf: Waf; cdn: Cdn; domains: { host: string; ok: boolean; name: string; value: string }[]; login: { on: boolean; redirect: string; google: boolean }; days: Awaited<ReturnType<typeof stats>> };

/** Backup criptografado (AES-256-GCM) em chunks. No máximo 1x por hora, ou logo após uma alteração. */
async function archive(uid: string, sites: Out[]) {
  const meta = await kv.get<{ at: number }>(`arch:${uid}`);
  if (meta && Date.now() - meta.at < 3_600_000) return { at: meta.at, mode: blobMode };
  if (!sites.length) return { at: 0, mode: blobMode };
  try {
    const at = Date.now();
    await putDoc(uid, "dashboard", { at, sites: sites.map(({ key, name, origins, preset, level, shield, waf, cdn, domains, login, days }) => ({ key, name, origins, preset, level, shield, waf, cdn, domains, login, days })) });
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
    const sites: Out[] = await Promise.all(found.map(async (x) => ({ key: x.key, name: x.name, origins: x.origins, preset: cleanPreset(x.preset), created: x.created, level: x.level ?? "balanced", shield: x.shield ?? DEFAULT_SHIELD, waf: x.waf ?? DEFAULT_WAF, cdn: x.cdn ?? DEFAULT_CDN, domains: (x.domains ?? []).map((d) => ({ ...d, name: txtName(d.host), value: domainToken(x.key, d.host) })), login: { on: !!x.login?.on, redirect: x.login?.redirect ?? "", google: !!(x.login?.gid && x.login.gsec) }, days: await stats(x.key) })));
    return NextResponse.json({ email: emailOf(a), sites, backup: await archive(s.uid, sites) });
  } catch (e) {
    console.error("[humanflare] /api/dashboard", e);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
