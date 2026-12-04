import { NextResponse } from "next/server";
import { open, safeEq } from "@/lib/hf/crypto";
import { getSite, track } from "@/lib/hf/sites";
import { codeFor, euCreate, euFind, withCode } from "@/lib/hf/enduser";

export async function GET(req: Request) {
  const url = new URL(req.url), back = (site: string) => NextResponse.redirect(new URL(`/login/${site}?erro=google`, req.url));
  try {
    const v = req.headers.get("cookie")?.match(/hf_lstate=([\w-]+)/)?.[1];
    const st = v ? open<{ state: string; site: string }>(v) : null, code = url.searchParams.get("code");
    if (!st) return NextResponse.redirect(new URL("/", req.url));
    const site = await getSite(st.site), gsec = site?.login?.gsec ? open<{ s: string }>(site.login.gsec)?.s : null;
    if (!site?.login?.on || !site.login.gid || !gsec || !code || !safeEq(st.state, url.searchParams.get("state") ?? "")) return back(st.site);
    const t = await fetch("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ code, grant_type: "authorization_code", client_id: site.login.gid, client_secret: gsec, redirect_uri: `${url.origin}/api/login/google/callback` }) }).then((r) => r.json());
    const u = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: `Bearer ${t.access_token}` } }).then((r) => r.json());
    if (!u.email || u.email_verified === false) return back(st.site);
    const email = String(u.email).toLowerCase();
    if (!(await euFind(site.key, email))) await euCreate(site.key, email);
    await track(site.key, "login");
    const res = NextResponse.redirect(withCode(site.login.redirect, codeFor(site.key, email)));
    res.cookies.set({ name: "hf_lstate", value: "", maxAge: 0, path: "/" });
    return res;
  } catch (e) {
    console.error("[humanflare] login google callback", e);
    return NextResponse.redirect(new URL("/", req.url));
  }
}
