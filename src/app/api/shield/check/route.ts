import { NextResponse } from "next/server";
import { analyze, decide, sane, type Level } from "@/lib/hf/score";
import { getSite, INTERNAL, track } from "@/lib/hf/sites";
import { DEFAULT_SHIELD, evalRules, integrity } from "@/lib/hf/shield";
import { bindOf, country, ray, safeRet, shieldCode, withCode } from "@/lib/hf/gate";
import { ip, rateLimit } from "@/lib/hf/guard";
import { logEvent } from "@/lib/hf/events";
import { wafHits } from "@/lib/hf/waf";
import { makeImageChallenge } from "@/lib/hf/images";
import type { Signals } from "@/lib/hf/types";

const out = (status: string, extra: object = {}, code = 200) => NextResponse.json({ status, ...extra }, { status: code });

export async function POST(req: Request) {
  try {
    const b = (await req.json().catch(() => null)) as { siteKey?: string; signals?: unknown; ret?: string } | null;
    const site = await getSite(b?.siteKey);
    if (!site || site.key === INTERNAL || !sane(b?.signals)) return out("error", { error: "invalid_request" }, 400);
    const sh = site.shield ?? DEFAULT_SHIELD, ret = safeRet(site.origins, b?.ret);
    if (!ret) return out("error", { error: "ret" }, 400);
    const rid = ray(), ua = req.headers.get("user-agent") ?? "", cx = { ip: ip(req), country: country(req), path: ret.pathname, ua };
    const bind = bindOf(ua), log = (act: "pass" | "image" | "block", why: string[]) => Promise.all([track(site.key, act), logEvent(site.key, { ray: rid, act, why, cc: cx.country, path: cx.path, ip: cx.ip, ua })]);
    const pass = async (risk: number, why: string[]) => { await log("pass", why); return out("pass", { ray: rid, redirect: withCode(ret.toString(), shieldCode(site.key, rid, risk, bind)) }); };
    const block = async (why: string[]) => { await log("block", why); return out("block", { ray: rid }); };
    const image = async (risk: number, why: string[]) => { await log("image", why); return out("image", { ray: rid, challenge: makeImageChallenge(site.key, { ret: ret.toString(), rid, risk, bind }) }); };

    if (!(await rateLimit(`s:${site.key}:${cx.ip}`, sh.rate.max, sh.rate.win * 1000))) return block(["limite_de_requisicoes"]);
    const rule = evalRules(sh.rules, cx);
    if (rule?.action === "block") return block([`regra_bloquear:${rule.id}`]);
    if (rule?.action === "allow") return pass(0, [`regra_permitir:${rule.id}`]);
    const wh = wafHits(site.waf, { path: ret.pathname, query: ret.search.slice(1), ua });
    if (wh.length) { await track(site.key, "waf"); if (site.waf?.mode === "block") return block(wh); }
    if (sh.mode === "off") return pass(0, ["escudo_desligado"]);

    const a = analyze(b!.signals as Signals), bi = sh.bic ? integrity(ua, req.headers.get("accept-language")) : { risk: 0, reasons: [] as string[] };
    const risk = Math.min(1, a.risk + bi.risk), why = [...a.reasons, ...bi.reasons, ...wh], lvl: Level = sh.mode === "managed" ? site.level ?? "balanced" : "strict";
    let verdict = decide(risk, lvl);
    if (sh.mode === "attack" && verdict === "pass" && (b!.signals as Signals).dwell < 4000) { verdict = "image"; why.push("modo_sob_ataque"); }
    if (rule?.action === "challenge" && verdict === "pass") { verdict = "image"; why.push(`regra_desafiar:${rule.id}`); }
    return verdict === "block" ? block(why) : verdict === "image" ? image(risk, why) : pass(risk, why.length ? why : ["comportamento_humano"]);
  } catch (e) {
    console.error("[humanflare] /api/shield/check", e);
    return out("error", { error: "server" }, 500);
  }
}
