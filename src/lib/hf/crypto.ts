import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "crypto";
import { secret } from "./env";

/** Deriva subchaves independentes do segredo mestre (.env). */
export const derive = (label: string): Buffer => createHmac("sha256", secret()).update(label).digest();

export const sha256 = (v: string): string => createHash("sha256").update(v).digest("hex");
/** Identificador irreversível (HMAC com pimenta): serve de chave no banco sem expor o e-mail. */
export const hmacId = (v: string): string => createHmac("sha256", derive("id-pepper")).update(v.trim().toLowerCase()).digest("hex");

export const safeEq = (a: string, b: string): boolean => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** AES-256-GCM: criptografa e autentica. Ninguém lê nem altera sem a chave. */
export function seal(data: object, ttlSec: number): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", derive("aes-key"), iv);
  const body = Buffer.concat([c.update(JSON.stringify({ d: data, e: Date.now() + ttlSec * 1000 }), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}

export function open<T>(token: string): T | null {
  try {
    const b = Buffer.from(token, "base64url");
    const d = createDecipheriv("aes-256-gcm", derive("aes-key"), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    const j = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"));
    return j.e > Date.now() ? (j.d as T) : null;
  } catch {
    return null;
  }
}
export const vault = (data: object) => seal(data, 60 * 60 * 24 * 365 * 30); // dado em repouso (30 anos)

const sc = (pw: string, salt: Buffer) =>
  new Promise<Buffer>((res, rej) =>
    scrypt(createHmac("sha256", derive("pw-pepper")).update(pw).digest(), salt, 64,
      { N: 32768, r: 8, p: 1, maxmem: 96 * 1024 * 1024 }, (e, k) => (e ? rej(e) : res(k))));

/** scrypt (memória-intensivo) + sal por usuário + pimenta do .env. */
export async function hashPw(pw: string): Promise<string> {
  const salt = randomBytes(16);
  return `s1$${salt.toString("base64url")}$${(await sc(pw, salt)).toString("base64url")}`;
}
export async function checkPw(pw: string, stored: string): Promise<boolean> {
  const [, s, h] = stored.split("$");
  if (!s || !h) return false;
  return timingSafeEqual(await sc(pw, Buffer.from(s, "base64url")), Buffer.from(h, "base64url"));
}

/** Chave opaca para o banco: HMAC irreversível. O banco nunca vê o nome real da chave. */
export const opaque = (v: string): string => createHmac("sha256", derive("kv-key")).update(v).digest("hex");
