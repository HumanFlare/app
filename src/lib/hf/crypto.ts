import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "crypto";

const key = (): Buffer => {
  const s = process.env.HUMANFLARE_SECRET;
  if (!s || s.length < 32) throw new Error("HUMANFLARE_SECRET ausente ou curto (mín. 32 caracteres)");
  return createHash("sha256").update(s).digest();
};

export const sha256 = (v: string): string => createHash("sha256").update(v).digest("hex");

export const safeEq = (a: string, b: string): boolean => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Criptografa + autentica (AES-256-GCM): ninguém lê nem altera o token. */
export function seal(data: object, ttlSec: number): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([c.update(JSON.stringify({ d: data, e: Date.now() + ttlSec * 1000 }), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}

export function open<T>(token: string): T | null {
  try {
    const b = Buffer.from(token, "base64url");
    const d = createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    const j = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"));
    return j.e > Date.now() ? (j.d as T) : null;
  } catch {
    return null;
  }
}
