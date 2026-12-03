"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Challenge } from "./ImageChallenge";

const ImageChallenge = dynamic(() => import("./ImageChallenge"), { ssr: false });
type St = "idle" | "working" | "image" | "ok" | "fail";
type Collector = { snapshot: () => unknown; stop: () => void };

export default function Humanflare({ siteKey, onToken, label = "Sou humano" }:
  { siteKey: string; onToken?: (t: string) => void; label?: string }) {
  const [st, setSt] = useState<St>("idle");
  const [ch, setCh] = useState<Challenge | null>(null);
  const col = useRef<Collector | null>(null);

  useEffect(() => {
    let alive = true;
    import("@/lib/hf/collector").then((m) => { if (alive) col.current = m.start(); });
    return () => { alive = false; col.current?.stop(); };
  }, []);

  const finish = (t: string | null) => { setCh(null); if (t) { setSt("ok"); onToken?.(t); } else setSt("fail"); };

  async function run() {
    if (!col.current || st === "working" || st === "ok") return;
    setSt("working");
    const r = await fetch("/api/challenge", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ siteKey, signals: col.current.snapshot() }) }).then((x) => x.json()).catch(() => ({ status: "block" }));
    if (r.status === "pass") finish(r.token);
    else if (r.status === "image") { setCh(r.challenge); setSt("image"); }
    else finish(null);
  }

  return (
    <div className={`hf hf-${st}`}>
      <div className="hf-row">
        <button type="button" className="hf-box" aria-label={label} aria-checked={st === "ok"} role="checkbox" onClick={run}>
          {st === "ok" ? "✓" : st === "fail" ? "✕" : st === "working" ? <i className="hf-spin" /> : ""}
        </button>
        <span className="hf-label" aria-live="polite">
          {st === "ok" ? "Verificado! Você é um humano." : st === "fail" ? "Tente novamente. A verificação falhou." : label}
        </span>
        <span className="hf-brand"><b>Human</b><em>flare</em></span>
      </div>
      {ch && <ImageChallenge c={ch} onDone={finish} />}
    </div>
  );
}
