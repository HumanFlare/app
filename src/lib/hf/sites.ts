import type { Site } from "./types";
export function getSite(key: unknown): Site | null {
  try {
    const list = JSON.parse(process.env.HUMANFLARE_SITES ?? "[]") as Site[];
    return list.find((s) => s.key === key) ?? null;
  } catch { return null; }
}
export function originOk(site: Site, origin: string | null): boolean {
  if (!origin) return false;
  return site.origins.includes(origin);
}
