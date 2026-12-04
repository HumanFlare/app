import { NextResponse } from "next/server";
import { createAcct, findAcct, sessionCookie } from "@/lib/hf/auth";
import { safeEq } from "@/lib/hf/crypto";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const code = url.searchParams.get("code"), state = url.searchParams.get("state") ?? "";
    const cookie = req.headers.get("cookie")?.match(/hf_state=([a-f0-9]+)/)?.[1];
    if (!code || !cookie || !safeEq(cookie, state)) return NextResponse.redirect(new URL("/auth?erro=google", req.url));
    const t = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({ code, grant_type: "authorization_code",
        client_id: process.env.GOOGLE_CLIENT_ID ?? "", client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        redirect_uri: process.env.GOOGLE_REDIRECT_URI ?? "" }),
    }).then((r) => r.json());
    const u = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: `Bearer ${t.access_token}` } }).then((r) => r.json());
    if (!u.email || u.email_verified === false) return NextResponse.redirect(new URL("/auth?erro=google", req.url));
    const email = String(u.email).toLowerCase();
    const a = (await findAcct(email)) ?? (await createAcct(email));
    if (a.role === "ping") return NextResponse.redirect(new URL("/auth?erro=google", req.url));
    const res = NextResponse.redirect(new URL("/dashboard", req.url));
    res.cookies.set(sessionCookie(a.id));
    res.cookies.set({ name: "hf_state", value: "", maxAge: 0, path: "/" });
    return res;
  } catch (e) {
    console.error("[humanflare] google callback", e);
    return NextResponse.redirect(new URL("/auth?erro=google", req.url));
  }
}
