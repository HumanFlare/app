/** Todos os ícones e SVGs ficam no CDN. Troque a base com NEXT_PUBLIC_ASSETS_BASE se precisar. */
export const ASSETS = (process.env.NEXT_PUBLIC_ASSETS_BASE ?? "https://cdn.files.joaoricardo.space/humanflare/assets").replace(/\/+$/, "");
export const asset = (name: string): string => `${ASSETS}/${name}`;
