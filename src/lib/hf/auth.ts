import { hmacId, open, seal, vault } from "./crypto";
import { isProd } from "./env";
import { consume } from "./guard";
import { kv } from "./store";
import { INTERNAL } from "./sites";
import type { PassToken } from "./types";

export type Acct = { id: string; emailEnc: string; pw?: string; created: number };
const WEEK = 60 * 60 * 24 * 7;

export const findAcct = (email: string) => kv.get<Acct>(`acct:${hmacId(email)}`);
export async function createAcct(email: string, pw?: string): Promise<Acct> {
  const a: Acct = { id: hmacId(email), emailEnc: vault({ e: email }), pw, created: Date.now() };
  await kv.set(`acct:${a.id}`, a);
  return a;
}
export const emailOf = (a: Acct) => open<{ e: string }>(a.emailEnc)?.e ?? "";

export const sessionCookie = (uid: string) => ({ name: "hf_session", value: seal({ uid }, WEEK), httpOnly: true, secure: isProd, sameSite: "lax" as const, path: "/", maxAge: WEEK });
export const getSession = (req: Request): { uid: string } | null => {
  const v = req.headers.get("cookie")?.match(/hf_session=([\w-]+)/)?.[1];
  return v ? open<{ uid: string }>(v) : null;
};
/** O próprio Humanflare protege o login: exige um token humano válido e de uso único. */
export function humanOk(tok: unknown): boolean {
  const t = typeof tok === "string" ? open<PassToken>(tok) : null;
  return !!t && t.kind === "pass" && t.site === INTERNAL && consume(t.jti);
}
