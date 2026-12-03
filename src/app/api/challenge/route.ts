import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { seal } from "@/lib/hf/crypto";
import { riskScore, decide } from "@/lib/hf/score";
import { getSite, originOk } from "@/lib/hf/sites";
import { ip, rateLimit } from "@/lib/hf/guard";
import { makeImageChallenge } from "@/lib/hf/images";
import type { Signals } from "@/lib/hf/types";

export async function POST(req: Request) {
  if (!rateLimit(`c:${ip(req)}`)) return NextResponse.json({ status: "block" }, { status: 429 });
  const body = (await req.json().catch(() => null)) as { siteKey?: string; signals?: Signals } | null;
  const site = getSite(body?.siteKey);
  if (!body?.signals || !site) return NextResponse.json({ status: "block" }, { status: 400 });
  const o = req.headers.get("origin");
  const self = new URL(req.url).origin;
  if (o !== self && !originOk(site, o)) return NextResponse.json({ status: "block" }, { status: 403 });

  const verdict = decide(riskScore(body.signals));
  if (verdict === "block") return NextResponse.json({ status: "block" });
  if (verdict === "image") return NextResponse.json({ status: "image", challenge: makeImageChallenge(site.key) });
  return NextResponse.json({ status: "pass", token: seal({ kind: "pass", site: site.key, jti: randomUUID() }, 120) });
}
