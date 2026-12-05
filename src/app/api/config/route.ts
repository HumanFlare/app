import { NextResponse } from "next/server";
import { getSite } from "@/lib/hf/sites";
import { DEFAULT_PRESET } from "@/lib/hf/preset";

/** Só devolve a aparência pública do widget. Nada de chaves ou origens. */
export async function GET(req: Request) {
  const site = await getSite(new URL(req.url).searchParams.get("sitekey")).catch(() => null);
  return NextResponse.json(site ? { ...site.preset, name: site.name, loginOn: !!site.login?.on, google: !!(site.login?.gid && site.login.gsec), shield: { mode: site.shield?.mode ?? "off", title: site.shield?.title ?? "", msg: site.shield?.msg ?? "" } } : DEFAULT_PRESET, { headers: { "cache-control": "public, max-age=30" } });
}
