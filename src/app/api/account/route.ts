import { NextResponse } from "next/server";
import { checkPw, hashPw } from "@/lib/hf/crypto";
import { createAcct, findAcct, humanOk, sessionCookie } from "@/lib/hf/auth";
import { ip, rateLimit } from "@/lib/hf/guard";

const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

/** Informa ao front se o botão do Google deve aparecer (só com API key configurada). */
export async function GET() {
  return NextResponse.json({ google: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) });
}

export async function POST(req: Request) {
  try {
    const b = (await req.json().catch(() => null)) as { op?: string; email?: string; password?: string; hf?: string } | null;
    if (!b) return fail("Requisição inválida.");
    if (b.op === "logout") {
      const res = NextResponse.json({ ok: true });
      res.cookies.set({ name: "hf_session", value: "", maxAge: 0, path: "/" });
      return res;
    }
    if (b.op !== "login" && b.op !== "signup") return fail("Requisição inválida.");
    if (!(await rateLimit(`a:${ip(req)}`, 10, 5 * 60_000))) return fail("Muitas tentativas. Aguarde alguns minutos.", 429);
    const email = String(b.email ?? "").trim().toLowerCase(), pw = String(b.password ?? "");
    if (email.length > 200 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("Informe um e-mail válido.");
    if (pw.length > 200) return fail("Senha longa demais.");
    if (b.op === "signup" && email === process.env.PING_EMAIL?.trim().toLowerCase()) return fail("Este e-mail não pode ser usado.", 409);
    if (!(await humanOk(b.hf))) return fail("Confirme que você é humano para continuar.", 403);

    if (b.op === "signup") {
      if (pw.length < 10) return fail("Use uma senha com pelo menos 10 caracteres.");
      if (await findAcct(email)) return fail("Este e-mail já tem conta. Entre com a sua senha.", 409);
      const a = await createAcct(email, await hashPw(pw));
      const res = NextResponse.json({ ok: true });
      res.cookies.set(sessionCookie(a.id));
      return res;
    }
    const a = await findAcct(email);
    const good = a?.pw && a.role !== "ping" ? await checkPw(pw, a.pw) : (await hashPw(pw), false); // custo igual quando a conta não existe
    if (!a || !good) return fail("E-mail ou senha incorretos.", 401);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(sessionCookie(a.id));
    return res;
  } catch (e) {
    console.error("[humanflare] /api/account", e);
    if (e instanceof Error && /HUMANFLARE_SECRET|SUPABASE/.test(e.message)) return fail("O servidor ainda não está configurado. Abra /api/health para ver o que falta.", 503);
    return fail("Não foi possível concluir agora. Tente novamente.", 500);
  }
}
