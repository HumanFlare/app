import { NextResponse } from "next/server";
import { safeEq, sha256 } from "@/lib/hf/crypto";
import { getSite } from "@/lib/hf/sites";
import { ip, rateLimit } from "@/lib/hf/guard";
import { wafEvent } from "@/lib/hf/gate";
import { DEFAULT_WAF, inspect } from "@/lib/hf/waf";

const str = (v: unknown, n = 8192) => (typeof v === "string" ? v.slice(0, n) : "");

/** O backend do cliente envia um resumo da requisição e recebe allow ou block. Exige a chave secreta do site. */
export async function POST(req: Request) {
  try {
    if (!(await rateLimit(`w:${ip(req)}`, 600))) return NextResponse.json({ ok: false }, { status: 429 });
    const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const site = await getSite(b?.siteKey);
    if (!site?.secretHash || typeof b?.secret !== "string" || !safeEq(sha256(b.secret), site.secretHash)) return NextResponse.json({ ok: false }, { status: 401 });
    const w = site.waf ?? DEFAULT_WAF, input = { path: str(b.path), query: str(b.query), body: str(b.body), ua: str(b.ua, 300) };
    const rules = inspect(input, w), action = rules.length && w.mode === "block" ? "block" : "allow";
    if (rules.length) await wafEvent(req, site.key, { path: input.path, act: action === "block" ? "block" : "pass", why: rules.map((r) => `waf:${r}`), ip: str(b.ip, 45), ua: input.ua });
    return NextResponse.json({ ok: true, action, rules, mode: w.mode });
  } catch (e) {
    console.error("[humanflare] /api/waf/inspect", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
