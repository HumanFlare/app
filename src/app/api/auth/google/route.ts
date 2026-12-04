import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { humanOk } from "@/lib/hf/auth";
import { isProd } from "@/lib/hf/env";

/** O login com Google só existe quando as chaves estão no .env e a pessoa passou pelo Humanflare. */
export async function GET(req: Request) {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) return NextResponse.json({ error: "Google não configurado" }, { status: 404 });
  if (!(await humanOk(new URL(req.url).searchParams.get("hf")))) return NextResponse.json({ error: "verificação necessária" }, { status: 403 });
  const state = randomBytes(16).toString("hex");
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID, redirect_uri: process.env.GOOGLE_REDIRECT_URI ?? "",
    response_type: "code", scope: "openid email profile", state,
  }).toString();
  const res = NextResponse.redirect(u);
  res.cookies.set("hf_state", state, { httpOnly: true, secure: isProd, sameSite: "lax", maxAge: 600, path: "/" });
  return res;
}
