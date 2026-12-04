import { NextResponse } from "next/server";
import { asset } from "@/lib/assets";
/** Navegadores pedem /favicon.ico sozinhos: redirecionamos para o CDN. */
export function GET(req: Request) {
  return NextResponse.redirect(new URL(asset("favicon.ico"), req.url), { status: 302, headers: { "cache-control": "public, max-age=86400" } });
}
