import { NextResponse } from "next/server";
import { checkPw, hashPw, safeEq } from "@/lib/hf/crypto";
import { createAcct, findAcct, pingCookie } from "@/lib/hf/auth";
import { ip, rateLimit } from "@/lib/hf/guard";

const no = (s = 401) => NextResponse.json({ ok: false }, { status: s });

/**
 * Login da conta de ping (usada pelo GitHub Actions todo dia).
 * A conta só existe se PING_EMAIL estiver no .env. Na primeira chamada com PING_PASSWORD ela é criada com a senha em scrypt.
 * O cookie resultante só abre /api/ping: não acessa dashboard nem sites.
 */
export async function POST(req: Request) {
  const E = process.env.PING_EMAIL?.trim().toLowerCase(), P = process.env.PING_PASSWORD;
  if (!E) return no(404);
  try {
    if (!(await rateLimit(`p:${ip(req)}`, 10, 5 * 60_000))) return no(429);
    const b = (await req.json().catch(() => null)) as { email?: string; password?: string } | null;
    const email = String(b?.email ?? "").trim().toLowerCase(), pw = String(b?.password ?? "");
    if (email !== E || !pw || pw.length > 200) { await hashPw(pw || "x"); return no(); }
    let a = await findAcct(email);
    // Só a senha do .env cria (ou renova) a conta de ping. Qualquer outra senha nunca cria nada.
    const envOk = !!P && safeEq(pw, P);
    if (envOk && (!a || a.role !== "ping" || !a.pw || !(await checkPw(pw, a.pw)))) a = await createAcct(email, await hashPw(pw), "ping");
    if (!a || a.role !== "ping" || !a.pw || !(await checkPw(pw, a.pw))) return no();
    const res = NextResponse.json({ ok: true });
    res.cookies.set(pingCookie(a.id));
    return res;
  } catch (e) {
    console.error("[humanflare] /api/ping/login", e);
    return no(500);
  }
}
