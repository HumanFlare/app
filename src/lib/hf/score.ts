import type { Signals } from "./types";

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
const std = (a: number[]) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };

export function sane(s: unknown): s is Signals {
  const x = s as Signals;
  return !!x && Array.isArray(x.moves) && x.moves.length <= 700 &&
    x.moves.every((p) => Array.isArray(p) && p.length === 3 && p.every((n) => Number.isFinite(n))) &&
    Number.isFinite(x.dwell) && typeof x.touch === "boolean" && typeof x.webdriver === "boolean";
}

export function analyze(s: Signals): { risk: number; reasons: string[] } {
  let r = 0; const why: string[] = [];
  const add = (v: number, m: string) => { r += v; why.push(m); };
  if (s.webdriver) add(0.6, "automacao_detectada");
  if (s.dwell < 400) add(0.35, "resposta_rapida_demais");
  if (s.plugins === 0 && s.langs === 0) add(0.2, "navegador_sem_perfil");
  if (!s.touch) {
    const m = s.moves.slice(-400);
    if (m.length < 8) add(0.3, "pouco_movimento");
    else {
      const sp: number[] = [], ang = new Set<number>();
      for (let i = 1; i < m.length; i++) {
        const dx = m[i][0] - m[i - 1][0], dy = m[i][1] - m[i - 1][1], dt = Math.max(m[i][2] - m[i - 1][2], 1);
        sp.push(Math.hypot(dx, dy) / dt);
        ang.add(Math.round((Math.atan2(dy, dx) * 180) / Math.PI / 10));
      }
      if (std(sp) / (mean(sp) || 1) < 0.15) add(0.3, "velocidade_constante");
      if (ang.size <= 2) add(0.3, "linha_reta");
      if (m.some((p, i) => i > 0 && p[2] <= m[i - 1][2])) add(0.2, "tempo_forjado");
    }
  }
  return { risk: Math.min(1, r), reasons: why };
}
export const riskScore = (s: Signals): number => analyze(s).risk;

export type Level = "relaxed" | "balanced" | "strict";
export const THRESHOLDS: Record<Level, [number, number]> = { relaxed: [0.5, 0.95], balanced: [0.35, 0.9], strict: [0.2, 0.8] };
export const decide = (r: number, l: Level = "balanced") => (r < THRESHOLDS[l][0] ? "pass" : r < THRESHOLDS[l][1] ? "image" : "block");

export function shape(m: [number, number, number][]) {
  const sp: number[] = [], ang = new Set<number>();
  for (let i = 1; i < m.length; i++) {
    const dx = m[i][0] - m[i - 1][0], dy = m[i][1] - m[i - 1][1], dt = Math.max(m[i][2] - m[i - 1][2], 1);
    sp.push(Math.hypot(dx, dy) / dt);
    ang.add(Math.round((Math.atan2(dy, dx) * 180) / Math.PI / 10));
  }
  return { cv: sp.length ? std(sp) / (mean(sp) || 1) : 0, dirs: ang.size };
}
