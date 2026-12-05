import { opaque } from "./crypto";

/** Verificação de posse de domínio por registro TXT em _humanflare.<domínio>. */
export const normHost = (v: unknown): string => String(v ?? "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[/?#].*$/, "").replace(/\.$/, "");
export const validHost = (h: string): boolean => /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(h);
export const txtName = (h: string): string => `_humanflare.${h}`;
export const domainToken = (site: string, h: string): string => `humanflare-verify=${opaque(`dv:${site}:${h}`).slice(0, 32)}`;

type Resolver = (name: string) => Promise<string[][]>;
export async function checkTxt(site: string, host: string): Promise<boolean> {
  const resolve: Resolver = (globalThis as { __hf_txt?: Resolver }).__hf_txt ?? (await import("dns")).promises.resolveTxt;
  try { return (await resolve(txtName(host))).some((parts) => parts.join("") === domainToken(site, host)); } catch { return false; }
}
