import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { seal } from "@/lib/hf/crypto";
import { decide, riskScore, sane } from "@/lib/hf/score";
import { getSite, originOk, track } from "@/lib/hf/sites";
import { ip, rateLimit } from "@/lib/hf/guard";
import { makeImageChallenge } from "@/lib/hf/images";

const out = (status: string, extra: object = {}, code = 200) => NextResponse.json({ status, ...extra }, { status: code });

export async function POST(req: Request) {
  try {
    if (!(await rateLimit(`c:${ip(req)}`))) return out("block", { error: "rate_limit" }, 429);
    const body = (await req.json().catch(() => null)) as { siteKey?: string; signals?: unknown } | null;
    const site = await getSite(body?.siteKey);
    if (!site || !sane(body?.signals)) return out("block", { error: "invalid_request" }, 400);
    const o = req.headers.get("origin");
    if (o && o !== new URL(req.url).origin && !originOk(site, o)) return out("block", { error: "origin" }, 403);

    const verdict = decide(riskScore(body!.signals as never), site.level ?? "balanced");
    await track(site.key, verdict);
    if (verdict === "block") return out("block");
    if (verdict === "image") return out("image", { challenge: makeImageChallenge(site.key) });
    return out("pass", { token: seal({ kind: "pass", site: site.key, jti: randomUUID() }, 120) });
  } catch (e) {
    console.error("[humanflare] /api/challenge", e);
    const cfg = e instanceof Error && e.message.includes("HUMANFLARE_SECRET"); // servidor sem variável de ambiente
    return out("block", { error: cfg ? "config" : "server" }, cfg ? 503 : 500);
  }
}
