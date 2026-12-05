import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { sha256, vault } from "@/lib/hf/crypto";
import { getSession } from "@/lib/hf/auth";
import { kv } from "@/lib/hf/store";
import { cleanPreset, DEFAULT_PRESET } from "@/lib/hf/preset";
import type { Site } from "@/lib/hf/sites";
import { cleanShield } from "@/lib/hf/shield";
import { cleanWaf } from "@/lib/hf/waf";
import { checkTxt, domainToken, normHost, txtName, validHost } from "@/lib/hf/domains";
import { cleanCdn, coveredBy, DEFAULT_CDN, hostOf } from "@/lib/hf/cdn-config";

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
    const b = (await req.json().catch(() => null)) as { op?: string; key?: string; name?: string; origin?: string; preset?: object; level?: string; on?: boolean; redirect?: string; gid?: string; gsecret?: string; shield?: object; host?: string; cdn?: object; waf?: object } | null;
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
    if (b.op === "level") {
      if (b.level !== "relaxed" && b.level !== "balanced" && b.level !== "strict") return fail("Nível inválido.");
      site.level = b.level; await kv.set(`site:${key}`, site);
      return NextResponse.json({ ok: true });
    }
    const verified = () => (site.domains ?? []).filter((d) => d.ok).map((d) => d.host);
    if (b.op === "waf") { site.waf = cleanWaf(b.waf as never); await kv.set(`site:${key}`, site); return NextResponse.json({ ok: true, waf: site.waf }); }
    if (b.op === "domain-add") {
      const host = normHost(b.host);
      if (!validHost(host)) return fail("Informe um domínio válido (ex.: cdn.joaoricardo.space).");
      const ds = site.domains ?? [];
      if (ds.length >= 10 && !ds.some((d) => d.host === host)) return fail("Limite de 10 domínios por site.");
      if (!ds.some((d) => d.host === host)) site.domains = [...ds, { host, ok: false }];
      await kv.set(`site:${key}`, site);
      return NextResponse.json({ ok: true, host, name: txtName(host), value: domainToken(key, host) });
    }
    if (b.op === "domain-verify") {
      const host = normHost(b.host), d = (site.domains ?? []).find((x) => x.host === host);
      if (!d) return fail("Domínio não cadastrado.", 404);
      d.ok = await checkTxt(key, host); await kv.set(`site:${key}`, site);
      return NextResponse.json({ ok: true, verified: d.ok, name: txtName(host), value: domainToken(key, host) });
    }
    if (b.op === "domain-remove") {
      const host = normHost(b.host); site.domains = (site.domains ?? []).filter((d) => d.host !== host);
      if (site.cdn?.on && !coveredBy(hostOf(site.cdn.origin), verified())) site.cdn.on = false; // sem domínio verificado o CDN para
      await kv.set(`site:${key}`, site);
      return NextResponse.json({ ok: true });
    }
    if (b.op === "cdn") {
      const r = cleanCdn(b.cdn as never, verified(), site.cdn ?? DEFAULT_CDN);
      if (r.error) return fail(r.error);
      site.cdn = r.cdn; await kv.set(`site:${key}`, site);
      return NextResponse.json({ ok: true, cdn: site.cdn });
    }
    if (b.op === "cdn-revoke") { site.cdn = { ...(site.cdn ?? DEFAULT_CDN), epoch: (site.cdn?.epoch ?? 0) + 1 }; await kv.set(`site:${key}`, site); return NextResponse.json({ ok: true }); }
    if (b.op === "shield") { site.shield = cleanShield(b.shield as never); await kv.set(`site:${key}`, site); return NextResponse.json({ ok: true, shield: site.shield }); }
    if (b.op === "login") {
      const raw = String(b.redirect ?? "").trim(), ro = raw ? origin(raw) : null;
      if (b.on && (!ro || !site.origins.includes(ro))) return fail("O endereço de retorno deve ser de um domínio autorizado deste site.");
      const lg = site.login ?? { on: false, redirect: "" };
      lg.on = !!b.on; lg.redirect = ro ? new URL(raw.includes("://") ? raw : `https://${raw}`).toString() : "";
      if (typeof b.gid === "string") {
        const gid = b.gid.trim().slice(0, 200);
        if (!gid) { delete lg.gid; delete lg.gsec; }
        else { lg.gid = gid; if (typeof b.gsecret === "string" && b.gsecret.trim()) lg.gsec = vault({ s: b.gsecret.trim().slice(0, 200) }); } // secret só cifrada
      }
      if (b.on && lg.gid && !lg.gsec) return fail("Informe também o Client Secret do Google.");
      site.login = lg; await kv.set(`site:${key}`, site);
      return NextResponse.json({ ok: true });
    }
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
