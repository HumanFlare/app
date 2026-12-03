import { NextResponse } from "next/server";
import { seal, sha256 } from "@/lib/hf/crypto";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const cookie = req.headers.get("cookie")?.match(/hf_state=([a-f0-9]+)/)?.[1];
  if (!code || !cookie || cookie !== url.searchParams.get("state")) return NextResponse.json({ error: "estado inválido" }, { status: 400 });
  const t = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ code, grant_type: "authorization_code",
      client_id: process.env.GOOGLE_CLIENT_ID ?? "", client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      redirect_uri: process.env.GOOGLE_REDIRECT_URI ?? "" }),
  }).then((r) => r.json());
  const u = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { authorization: `Bearer ${t.access_token}` },
  }).then((r) => r.json());
  if (!u.email) return NextResponse.json({ error: "falha no login" }, { status: 401 });
  // id = hash do e-mail (para o banco); dados pessoais só dentro do cookie criptografado.
  const session = seal({ id: sha256(String(u.email).toLowerCase()), email: u.email, name: u.name }, 60 * 60 * 24 * 7);
  const res = NextResponse.redirect(new URL("/", req.url));
  res.cookies.set("hf_session", session, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 604800, path: "/" });
  res.cookies.delete("hf_state");
  return res;
}
