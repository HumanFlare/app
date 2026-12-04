import { hmacId, open, seal, vault } from "./crypto";
import { isProd } from "./env";
import { consume } from "./guard";
import { kv } from "./store";
import { INTERNAL } from "./sites";
import type { PassToken } from "./types";

export type Acct = { id: string; emailEnc: string; pw?: string; created: number; role?: "ping" };
const WEEK = 60 * 60 * 24 * 7;
const cookieOf = (req: Request, name: string) => req.headers.get("cookie")?.match(new RegExp(`(?:^|; )${name}=([\\w-]+)`))?.[1];

export const findAcct = (email: string) => kv.get<Acct>(`acct:${hmacId(email)}`);
export async function createAcct(email: string, pw?: string, role?: "ping"): Promise<Acct> {
  const a: Acct = { id: hmacId(email), emailEnc: vault({ e: email }), pw, created: Date.now(), ...(role ? { role } : {}) };
  await kv.set(`acct:${a.id}`, a);
  return a;
}
export const emailOf = (a: Acct) => open<{ e: string }>(a.emailEnc)?.e ?? "";

export const sessionCookie = (uid: string) => ({ name: "hf_session", value: seal({ uid }, WEEK), httpOnly: true, secure: isProd, sameSite: "lax" as const, path: "/", maxAge: WEEK });
export const getSession = (req: Request): { uid: string } | null => {
  const v = cookieOf(req, "hf_session"), s = v ? open<{ uid: string; ping?: boolean }>(v) : null;
  return s && !s.ping ? { uid: s.uid } : null;
};
/** A conta de ping tem um cookie próprio, curto, que só vale para /api/ping. */
export const pingCookie = (uid: string) => ({ name: "hf_ping", value: seal({ uid, ping: true }, 900), httpOnly: true, secure: isProd, sameSite: "strict" as const, path: "/", maxAge: 900 });
export const getPing = (req: Request): { uid: string } | null => {
  const v = cookieOf(req, "hf_ping"), s = v ? open<{ uid: string; ping?: boolean }>(v) : null;
  return s?.ping ? { uid: s.uid } : null;
};
/** Exige um token humano válido (do Humanflare) e de uso único, emitido para o site esperado. */
export async function humanOk(tok: unknown, site: string = INTERNAL): Promise<boolean> {
  const t = typeof tok === "string" ? open<PassToken>(tok) : null;
  return !!t && t.kind === "pass" && t.site === site && (await consume(t.jti));
}
