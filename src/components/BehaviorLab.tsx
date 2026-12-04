"use client";
import { useEffect, useRef, useState, type PointerEvent as RPE } from "react";
import { decide, riskScore, shape, THRESHOLDS, type Level } from "@/lib/hf/score";
import type { Signals } from "@/lib/hf/types";

type Pt = [number, number, number];
const LV: [Level, string][] = [["relaxed", "Relaxado"], ["balanced", "Equilibrado"], ["strict", "Estrito"]];
const VERDICT = { pass: ["Parece humano", "var(--ok)"], image: ["Pediria imagens", "#ffd08a"], block: ["Seria bloqueado", "var(--err)"] } as const;

/** Laboratório: calcula, no seu navegador, a mesma pontuação usada no servidor. Nada é enviado. */
export default function BehaviorLab() {
  const box = useRef<HTMLCanvasElement>(null), pts = useRef<Pt[]>([]), t0 = useRef(0), robot = useRef(0), simRef = useRef(false);
  const [lv, setLv] = useState<Level>("balanced");
  const [r, setR] = useState(0.3), [m, setM] = useState({ cv: 0, dirs: 0 }), [n, setN] = useState(0), [sim, setSim] = useState(false);

  useEffect(() => {
    const c = box.current; const x = c?.getContext("2d"); if (!c || !x) return;
    t0.current = performance.now();
    const dpr = Math.min(2, devicePixelRatio || 1); let w = 0, h = 0, raf = 0;
    const size = () => { const b = c.getBoundingClientRect(); w = b.width; h = b.height; c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); const ro = new ResizeObserver(size); ro.observe(c);
    const draw = () => {
      x.clearRect(0, 0, w, h); const p = pts.current.slice(-120);
      for (let i = 1; i < p.length; i++) { x.strokeStyle = `rgba(255,138,0,${i / p.length})`; x.lineWidth = 1 + (i / p.length) * 2.5; x.beginPath(); x.moveTo(p[i - 1][0], p[i - 1][1]); x.lineTo(p[i][0], p[i][1]); x.stroke(); }
      if (p.length) { const l = p[p.length - 1]; x.fillStyle = "#ffb000"; x.shadowColor = "#ff8a00"; x.shadowBlur = 18; x.beginPath(); x.arc(l[0], l[1], 5, 0, 6.3); x.fill(); x.shadowBlur = 0; }
      raf = requestAnimationFrame(draw);
    };
    draw();
    const tick = setInterval(() => {
      const mv = pts.current.slice(-400);
      const s: Signals = { moves: mv, clicks: 0, keys: 0, dwell: performance.now() - t0.current, touch: false, webdriver: simRef.current, plugins: navigator.plugins?.length ?? 1, langs: navigator.languages?.length ?? 1 };
      setR(riskScore(s)); setM(shape(mv)); setN(mv.length);
    }, 120);
    return () => { cancelAnimationFrame(raf); clearInterval(tick); ro.disconnect(); clearInterval(robot.current); };
  }, []);

  const move = (e: RPE<HTMLCanvasElement>) => {
    if (sim) return; const b = e.currentTarget.getBoundingClientRect();
    pts.current.push([e.clientX - b.left, e.clientY - b.top, Math.round(performance.now() - t0.current)]);
    if (pts.current.length > 700) pts.current.shift();
  };
  const runRobot = () => {
    if (sim) return; setSim(true); simRef.current = true; pts.current = []; const b = box.current!.getBoundingClientRect(); let i = 0, t = Math.round(performance.now() - t0.current);
    robot.current = window.setInterval(() => {
      i++; t += 16; pts.current.push([20 + i * ((b.width - 40) / 140), b.height / 2, t]);
      if (i >= 140) { clearInterval(robot.current); setTimeout(() => { setSim(false); simRef.current = false; }, 1600); }
    }, 16);
  };

  const [a, b] = THRESHOLDS[lv], v = VERDICT[decide(r, lv)], seg = (from: number, to: number) => ({ strokeDasharray: `${(to - from) * 100} ${100 - (to - from) * 100}`, strokeDashoffset: -from * 100 });
  return (
    <div className="lab">
      <div className="lab-stage">
        <canvas ref={box} onPointerMove={move} aria-label="Área de teste de movimento do mouse" />
        <span className="lab-hint">{sim ? "Robô simples em ação…" : n < 8 ? "Mova o mouse aqui" : "Continue se movendo"}</span>
      </div>
      <div className="lab-panel">
        <svg viewBox="0 0 120 70" className="gauge" role="img" aria-label={`Risco ${Math.round(r * 100)} de 100`}>
          <path d="M10 62A50 50 0 0 1 110 62" pathLength={100} className="g-ok" style={seg(0, a)} />
          <path d="M10 62A50 50 0 0 1 110 62" pathLength={100} className="g-mid" style={seg(a, b)} />
          <path d="M10 62A50 50 0 0 1 110 62" pathLength={100} className="g-bad" style={seg(b, 1)} />
          <g className="needle" style={{ transform: `rotate(${-90 + r * 180}deg)` }}><line x1="60" y1="62" x2="60" y2="20" /><circle cx="60" cy="62" r="4" /></g>
        </svg>
        <p className="verdict" style={{ color: v[1] }}>{v[0]}</p>
        <dl className="metrics"><div><dt>Risco</dt><dd>{Math.round(r * 100)}/100</dd></div><div><dt>Pontos lidos</dt><dd>{n}</dd></div><div><dt>Variação de velocidade</dt><dd>{m.cv.toFixed(2)}</dd></div><div><dt>Direções distintas</dt><dd>{m.dirs}</dd></div></dl>
        <div className="seg">{LV.map(([k, l]) => (<button key={k} className={k === lv ? "on" : ""} onClick={() => setLv(k)}>{l}</button>))}</div>
        <button className="btn ghost" onClick={runRobot} disabled={sim}>Simular um robô simples</button>
      </div>
    </div>
  );
}
