export const isProd = process.env.NODE_ENV === "production";

/** Segredo mestre. Em produção é obrigatório; em desenvolvimento usa um valor fixo para o projeto rodar sem .env. */
export function secret(): string {
  const s = process.env.HUMANFLARE_SECRET;
  if (s && s.length >= 32) return s;
  if (isProd) throw new Error("HUMANFLARE_SECRET ausente ou curto (mín. 32 caracteres)");
  return "dev-only-secret-do-not-use-in-production-0123456789";
}
