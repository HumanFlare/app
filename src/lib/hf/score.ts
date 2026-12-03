import type { Signals } from "./types";

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
const std = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };

/** Rejeita formatos inesperados antes de qualquer cálculo. */
export function sane(s: unknown): s is Signals {
  const x = s as Signals;
  return !!x && Array.isArray(x.moves) && x.moves.length <= 700 &&
    x.moves.every((p) => Array.isArray(p) && p.length === 3 && p.every((n) => Number.isFinite(n))) &&
    Number.isFinite(x.dwell) && typeof x.touch === "boolean" && typeof x.webdriver === "boolean";
}

/** 0 = parece humano, 1 = parece robô. A decisão é sempre do servidor. */
export function riskScore(s: Signals): number {
  let r = 0;
  if (s.webdriver) r += 0.6;
  if (s.dwell < 400) r += 0.35;
  if (s.plugins === 0 && s.langs === 0) r += 0.2;
  if (!s.touch) {
    const m = s.moves.slice(-400);
    if (m.length < 8) r += 0.3;
    else {
      const sp: number[] = [], ang = new Set<number>();
      for (let i = 1; i < m.length; i++) {
        const dx = m[i][0] - m[i - 1][0], dy = m[i][1] - m[i - 1][1], dt = Math.max(m[i][2] - m[i - 1][2], 1);
        sp.push(Math.hypot(dx, dy) / dt);
        ang.add(Math.round((Math.atan2(dy, dx) * 180) / Math.PI / 10));
      }
      if (std(sp) / (mean(sp) || 1) < 0.15) r += 0.3; // velocidade robótica constante
      if (ang.size <= 2) r += 0.3; // linha reta perfeita
      if (m.some((p, i) => i > 0 && p[2] <= m[i - 1][2])) r += 0.2; // tempo forjado
    }
  }
  return Math.min(1, r);
}
export const decide = (r: number) => (r < 0.35 ? "pass" : r < 0.9 ? "image" : "block");
