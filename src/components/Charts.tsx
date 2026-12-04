"use client";
import { useEffect, useState } from "react";

export function CountUp({ to, ms = 900, suffix = "" }: { to: number; ms?: number; suffix?: string }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / ms); setV(Math.round(to * (1 - (1 - p) ** 3))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <>{v.toLocaleString("pt-BR")}{suffix}</>;
}

type D = { day: string; pass: number; image: number; block: number };
export function AreaChart({ days }: { days: D[] }) {
  const W = 600, H = 180, P = 10;
  const tot = days.map((d) => d.pass + d.image + d.block), blk = days.map((d) => d.block), max = Math.max(1, ...tot);
  const line = (a: number[]) => a.map((v, i) => `${i ? "L" : "M"}${(P + (i * (W - 2 * P)) / Math.max(1, a.length - 1)).toFixed(1)} ${(H - P - (v / max) * (H - 2 * P)).toFixed(1)}`).join(" ");
  const t = line(tot);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Verificações por dia nos últimos 30 dias">
      <defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--or)" stopOpacity=".4" /><stop offset="1" stopColor="var(--or)" stopOpacity="0" /></linearGradient></defs>
      {[0.25, 0.5, 0.75].map((g) => (<line key={g} x1={P} x2={W - P} y1={H - P - g * (H - 2 * P)} y2={H - P - g * (H - 2 * P)} className="grid" />))}
      <path d={`${t} L${W - P} ${H - P} L${P} ${H - P} Z`} fill="url(#ar)" className="area" />
      <path d={t} pathLength={1} className="draw" />
      <path d={line(blk)} pathLength={1} className="draw draw-err" />
    </svg>
  );
}

export function Donut({ parts }: { parts: { v: number; c: string }[] }) {
  const sum = parts.reduce((s, p) => s + p.v, 0) || 1;
  let cum = 0;
  return (
    <svg viewBox="0 0 100 100" className="donut" role="img" aria-label="Distribuição dos resultados">
      <circle cx="50" cy="50" r="38" className="donut-bg" pathLength={100} />
      {parts.map((p, i) => { const pct = (p.v / sum) * 100, o = -cum; cum += pct;
        return <circle key={i} cx="50" cy="50" r="38" pathLength={100} stroke={p.c} strokeDasharray={`${Math.max(0, pct - 0.6)} ${100 - Math.max(0, pct - 0.6)}`} strokeDashoffset={o} className="donut-arc" />; })}
    </svg>
  );
}

export function Spark({ values }: { values: number[] }) {
  const max = Math.max(1, ...values), W = 80, H = 24;
  const d = values.map((v, i) => `${i ? "L" : "M"}${(i * W) / Math.max(1, values.length - 1)} ${(H - 2 - (v / max) * (H - 4)).toFixed(1)}`).join(" ");
  return (<svg viewBox={`0 0 ${W} ${H}`} className="spark" aria-hidden><path d={d} pathLength={1} /></svg>);
}
