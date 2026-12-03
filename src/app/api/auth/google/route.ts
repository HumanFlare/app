import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { open } from "@/lib/hf/crypto";
import type { PassToken } from "@/lib/hf/types";

/** Login só começa depois de passar pelo Humanflare: /api/auth/google?hf=<token> */
export async function GET(req: Request) {
  const hf = new URL(req.url).searchParams.get("hf");
  const t = hf ? open<PassToken>(hf) : null;
  if (!t || t.kind !== "pass") return NextResponse.json({ error: "verificação necessária" }, { status: 403 });
  const state = randomBytes(16).toString("hex");
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "", redirect_uri: process.env.GOOGLE_REDIRECT_URI ?? "",
    response_type: "code", scope: "openid email profile", state,
  }).toString();
  const res = NextResponse.redirect(u);
  res.cookies.set("hf_state", state, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: "/" });
  return res;
}
