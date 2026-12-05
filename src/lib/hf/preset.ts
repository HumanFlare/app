export type Preset = { accent: string; theme: "dark" | "light"; radius: number; label: string; mode: "checkbox" | "auto" };
export const DEFAULT_PRESET: Preset = { accent: "#ff8a00", theme: "dark", radius: 14, label: "Sou humano", mode: "checkbox" };

export function cleanPreset(p?: Partial<Preset>): Preset {
  const d = DEFAULT_PRESET;
  const r = Number(p?.radius ?? d.radius);
  return {
    accent: /^#[0-9a-f]{6}$/i.test(p?.accent ?? "") ? (p!.accent as string) : d.accent,
    theme: p?.theme === "light" ? "light" : "dark",
    radius: Number.isFinite(r) ? Math.min(24, Math.max(0, Math.round(r))) : d.radius,
    mode: p?.mode === "auto" ? "auto" : "checkbox",
    label: String(p?.label ?? d.label).replace(/[<>]/g, "").trim().slice(0, 40) || d.label,
  };
}
