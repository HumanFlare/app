"use client";
import { useEffect, useRef } from "react";

/** Luz que segue o mouse + barra de progresso de rolagem. */
export default function FX() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const mv = (e: PointerEvent) => { document.documentElement.style.setProperty("--mx", `${e.clientX}px`); document.documentElement.style.setProperty("--my", `${e.clientY}px`); };
    const sc = () => { const h = document.documentElement; const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight); if (bar.current) bar.current.style.transform = `scaleX(${p})`; };
    addEventListener("pointermove", mv, { passive: true }); addEventListener("scroll", sc, { passive: true }); sc();
    return () => { removeEventListener("pointermove", mv); removeEventListener("scroll", sc); };
  }, []);
  return (<><div className="spot" aria-hidden /><div className="progress" ref={bar} aria-hidden /></>);
}
