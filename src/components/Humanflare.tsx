"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import type { Challenge } from "./ImageChallenge";
import { DEFAULT_PRESET, type Preset } from "@/lib/hf/preset";
import { asset } from "@/lib/assets";

const ImageChallenge = dynamic(() => import("./ImageChallenge"), { ssr: false });
type St = "idle" | "working" | "image" | "ok" | "fail";
type Collector = { snapshot: () => unknown; stop: () => void };
const NOTES: Record<string, string> = {
  config: "Serviço indisponível: o servidor ainda não foi configurado.",
  server: "Serviço indisponível no momento. Tente novamente.",
  rate_limit: "Muitas tentativas. Aguarde um instante.",
  origin: "Este domínio não está autorizado para esta chave.",
};

export default function Humanflare({ siteKey, onToken, preset = DEFAULT_PRESET }: { siteKey: string; onToken?: (t: string) => void; preset?: Preset }) {
  const [st, setSt] = useState<St>("idle");
  const [ch, setCh] = useState<Challenge | null>(null);
  const [note, setNote] = useState("");
  const col = useRef<Collector | null>(null);

  useEffect(() => {
    let alive = true;
    import("@/lib/hf/collector").then((m) => { if (alive) col.current = m.start(); });
    return () => { alive = false; col.current?.stop(); col.current = null; };
  }, []);

  const finish = (t: string | null, why = "") => { setCh(null); setNote(why); if (t) { setSt("ok"); onToken?.(t); } else setSt("fail"); };

  async function run() {
    if (!col.current || st === "working" || st === "ok" || st === "image") return;
    setSt("working"); setNote("");
    const r = await fetch("/api/challenge", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ siteKey, signals: col.current.snapshot() }) }).then((x) => x.json()).catch(() => ({ status: "block", error: "server" }));
    if (r.status === "pass") finish(r.token);
    else if (r.status === "image") { setCh(r.challenge); setSt("image"); }
    else finish(null, NOTES[r.error as string] ?? "");
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (preset.mode !== "auto") return; const t = setTimeout(run, 1600); return () => clearTimeout(t); }, [preset.mode]);

  const style = { "--or": preset.accent, "--r": `${preset.radius}px` } as CSSProperties;
  return (
    <div className={`hf hf-${st}${preset.theme === "light" ? " hf-light" : ""}`} style={style}>
      <div className="hf-row">
        <button type="button" className="hf-box" role="checkbox" aria-checked={st === "ok"} aria-label={preset.label} onClick={run}>
          {st === "ok" ? <img src={asset("check.svg")} width={22} height={22} alt="" /> : st === "fail" ? <img src={asset("cross.svg")} width={18} height={18} alt="" /> : st === "working" ? <i className="hf-spin" /> : ""}
        </button>
        <span className="hf-label" aria-live="polite">
          {st === "ok" ? "Verificado! Você é um humano." : st === "fail" ? note || "Tente novamente. A verificação falhou." : st === "working" ? "Analisando…" : preset.label}
        </span>
        <span className="hf-brand"><b>Human</b><em>flare</em></span>
      </div>
      {st === "working" && <span className="hf-scan" aria-hidden />}
      {ch && <ImageChallenge c={ch} onDone={finish} />}
    </div>
  );
}
