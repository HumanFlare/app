"use client";
import { useEffect, useRef } from "react";

/** Rede de partículas que reage ao mouse. Pausa quando a aba fica oculta e respeita "reduzir movimento". */
export default function ParticleField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current, x = c?.getContext("2d");
    if (!c || !x || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    let w = 0, h = 0, raf = 0, mx = -999, my = -999;
    const P = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.00025, vy: (Math.random() - 0.5) * 0.00025 }));
    const size = () => { const b = c.getBoundingClientRect(); w = b.width; h = b.height; c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); const ro = new ResizeObserver(size); ro.observe(c);
    const mv = (e: PointerEvent) => { const b = c.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; };
    addEventListener("pointermove", mv, { passive: true });
    const loop = () => {
      x.clearRect(0, 0, w, h);
      for (const p of P) {
        p.x += p.vx * 16; p.y += p.vy * 16;
        if (p.x < 0 || p.x > 1) p.vx *= -1; if (p.y < 0 || p.y > 1) p.vy *= -1;
        const dx = mx - p.x * w, dy = my - p.y * h, d = Math.hypot(dx, dy);
        if (d < 150 && d > 1) { p.x += (dx / d) * 0.0014; p.y += (dy / d) * 0.0014; }
      }
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const d = Math.hypot((P[i].x - P[j].x) * w, (P[i].y - P[j].y) * h);
        if (d < 120) { x.strokeStyle = `rgba(255,138,0,${(1 - d / 120) * 0.35})`; x.beginPath(); x.moveTo(P[i].x * w, P[i].y * h); x.lineTo(P[j].x * w, P[j].y * h); x.stroke(); }
      }
      x.fillStyle = "rgba(255,160,40,.8)";
      for (const p of P) { x.beginPath(); x.arc(p.x * w, p.y * h, 1.8, 0, 6.3); x.fill(); }
      raf = requestAnimationFrame(loop);
    };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) loop(); };
    document.addEventListener("visibilitychange", vis); loop();
    return () => { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener("pointermove", mv); document.removeEventListener("visibilitychange", vis); };
  }, []);
  return <canvas ref={ref} className="particles" aria-hidden />;
}
