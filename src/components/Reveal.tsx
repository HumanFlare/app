"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/** Entra com animação quando aparece na tela (uma vez). */
export default function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`reveal${on ? " in" : ""} ${className}`} style={{ "--d": `${delay}ms` } as CSSProperties}>{children}</div>;
}
