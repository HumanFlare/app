import { NextResponse } from "next/server";
import { secret } from "@/lib/hf/env";
import { blobMode, dbMode } from "@/lib/hf/store";
import { ASSETS } from "@/lib/assets";

/** Diagnóstico sem expor valores: só diz se cada parte está configurada. */
export async function GET() {
  let s = true;
  try { secret(); } catch { s = false; }
  return NextResponse.json(
    { secret: s, database: dbMode, backup: blobMode, ping: !!process.env.PING_EMAIL, google: !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET), assets: ASSETS },
    { headers: { "cache-control": "no-store" } },
  );
}
