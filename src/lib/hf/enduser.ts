import { randomUUID } from "crypto";
import { hmacId, open, seal, vault } from "./crypto";
import { kv } from "./store";

/** Usuários finais dos sites dos clientes (login hospedado). Chave = hash; e-mail cifrado; senha em scrypt. */
export type EU = { emailEnc: string; pw?: string; created: number };
const key = (site: string, email: string) => `eu:${site}:${hmacId(email)}`;
export const euFind = (site: string, email: string) => kv.get<EU>(key(site, email));
export async function euCreate(site: string, email: string, pw?: string): Promise<EU> {
  const u: EU = { emailEnc: vault({ e: email }), pw, created: Date.now() };
  await kv.set(key(site, email), u);
  return u;
}
export const euId = (site: string, email: string) => hmacId(`${site}:${email}`);
/** Código de uso único (2 min) que o site do cliente troca por { id, email } no backend. */
export const codeFor = (site: string, email: string) => seal({ kind: "code", site, id: euId(site, email), email, jti: randomUUID() }, 120);
export const withCode = (redirect: string, code: string) => { const u = new URL(redirect); u.searchParams.set("code", code); return u.toString(); };
export const readEmail = (u: EU) => open<{ e: string }>(u.emailEnc)?.e ?? "";
