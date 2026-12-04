import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { seal } from "@/lib/hf/crypto";
import { humanOk } from "@/lib/hf/auth";
import { isProd } from "@/lib/hf/env";
import { getSite } from "@/lib/hf/sites";

/** Google do SITE do cliente: só existe se ele configurou Client ID e Secret no painel. */
export async function GET(req: Request) {
  const u = new URL(req.url), site = await getSite(u.searchParams.get("site")).catch(() => null);
  if (!site?.login?.on || !site.login.gid || !site.login.gsec) return NextResponse.json({ error: "Google não configurado" }, { status: 404 });
  if (!(await humanOk(u.searchParams.get("hf"), site.key))) return NextResponse.json({ error: "verificação necessária" }, { status: 403 });
  const state = randomBytes(16).toString("hex"), g = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  g.search = new URLSearchParams({ client_id: site.login.gid, redirect_uri: `${u.origin}/api/login/google/callback`, response_type: "code", scope: "openid email", state }).toString();
  const res = NextResponse.redirect(g);
  res.cookies.set({ name: "hf_lstate", value: seal({ state, site: site.key }, 600), httpOnly: true, secure: isProd, sameSite: "lax", maxAge: 600, path: "/" });
  return res;
}
