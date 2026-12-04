"use client";
import { useEffect, useRef, useState } from "react";
import { CountUp } from "./Charts";

const S: [number, string, string][] = [[256, " bits", "de criptografia nos tokens (AES-GCM)"], [2, " min", "de validade de cada token"], [1, " uso", "por token: sem repetição"], [4, "", "linguagens com código pronto"]];
export default function Stats() {
  const ref = useRef<HTMLDivElement>(null);
  const [go, setGo] = useState(false);
  useEffect(() => { const el = ref.current; if (!el) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setGo(true); io.disconnect(); } }, { threshold: 0.4 }); io.observe(el); return () => io.disconnect(); }, []);
  return (
    <div className="stats" ref={ref}>
      {S.map(([v, suf, l]) => (<div key={l}><strong>{go ? <CountUp to={v} suffix={suf} ms={1300} /> : `0${suf}`}</strong><span>{l}</span></div>))}
    </div>
  );
}
