import { NextResponse } from "next/server";
import { checkPw, hashPw } from "@/lib/hf/crypto";
import { humanOk } from "@/lib/hf/auth";
import { ip, rateLimit } from "@/lib/hf/guard";
import { getSite, track } from "@/lib/hf/sites";
import { codeFor, euCreate, euFind, withCode } from "@/lib/hf/enduser";

const fail = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

/** Login hospedado: e-mail e senha dos usuários dos SEUS clientes. Exige passar pelo Humanflare. */
export async function POST(req: Request) {
  try {
    const b = (await req.json().catch(() => null)) as { siteKey?: string; op?: string; email?: string; password?: string; hf?: string } | null;
    const site = await getSite(b?.siteKey);
    if (!b || !site?.login?.on || !site.login.redirect) return fail("O login não está habilitado para este site.", 404);
    if (b.op !== "login" && b.op !== "signup") return fail("Requisição inválida.");
    if (!(await rateLimit(`l:${site.key}:${ip(req)}`, 10, 5 * 60_000))) return fail("Muitas tentativas. Aguarde alguns minutos.", 429);
    const email = String(b.email ?? "").trim().toLowerCase(), pw = String(b.password ?? "");
    if (email.length > 200 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail("Informe um e-mail válido.");
    if (pw.length > 200) return fail("Senha longa demais.");
    if (!(await humanOk(b.hf, site.key))) return fail("Confirme que você é humano para continuar.", 403);

    if (b.op === "signup") {
      if (pw.length < 10) return fail("Use uma senha com pelo menos 10 caracteres.");
      if (await euFind(site.key, email)) return fail("Este e-mail já tem conta. Entre com a sua senha.", 409);
      await euCreate(site.key, email, await hashPw(pw));
    } else {
      const u = await euFind(site.key, email);
      const good = u?.pw ? await checkPw(pw, u.pw) : (await hashPw(pw), false); // custo igual quando a conta não existe
      if (!u || !good) return fail("E-mail ou senha incorretos.", 401);
    }
    await track(site.key, "login");
    return NextResponse.json({ ok: true, redirect: withCode(site.login.redirect, codeFor(site.key, email)) });
  } catch (e) {
    console.error("[humanflare] /api/login", e);
    return fail("Não foi possível concluir agora. Tente novamente.", 500);
  }
}
