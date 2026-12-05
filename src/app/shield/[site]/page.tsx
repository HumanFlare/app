"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useParams } from "next/navigation";
import Logo from "@/components/Logo";
import ParticleField from "@/components/ParticleField";
import ImageChallenge, { type Challenge } from "@/components/ImageChallenge";
import { asset } from "@/lib/assets";
import { DEFAULT_PRESET, type Preset } from "@/lib/hf/preset";

type Cfg = Preset & { name?: string; shield?: { mode: string; title: string; msg: string } };
type Phase = "scan" | "image" | "ok" | "block" | "error";
const STEPS = ["Lendo o comportamento do navegador", "Validando a conexão", "Gerando a credencial de acesso"];

export default function Shield() {
  const site = useParams<{ site: string }>().site, ran = useRef(false);
  const [cfg, setCfg] = useState<Cfg>({ ...DEFAULT_PRESET }), [phase, setPhase] = useState<Phase>("scan"), [step, setStep] = useState(0);
  const [ch, setCh] = useState<Challenge | null>(null), [rid, setRid] = useState(""), [err, setErr] = useState("");

  const done = (redirect: string) => { setPhase("ok"); setTimeout(() => location.replace(redirect), 900); };

  useEffect(() => {
    if (ran.current) return; ran.current = true;
    (async () => {
      const ret = new URLSearchParams(location.search).get("ret") ?? "";
      if (!ret) { setErr("Endereço de retorno ausente."); return setPhase("error"); }
      const c: Cfg = await fetch(`/api/config?sitekey=${encodeURIComponent(site)}`).then((r) => r.json()).catch(() => ({ ...DEFAULT_PRESET }));
      setCfg(c);
      const col = (await import("@/lib/hf/collector")).start(), wait = c.shield?.mode === "attack" ? 5200 : 2200;
      const tick = setInterval(() => setStep((s) => Math.min(2, s + 1)), wait / 3);
      await new Promise((r) => setTimeout(r, wait)); clearInterval(tick); setStep(3);
      const res = await fetch("/api/shield/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ siteKey: site, ret, signals: col.snapshot() }) }).then((r) => r.json()).catch(() => ({ status: "error" }));
      col.stop(); setRid(res.ray ?? "");
      if (res.status === "pass") done(res.redirect);
      else if (res.status === "image") { setCh(res.challenge); setPhase("image"); }
      else if (res.status === "block") setPhase("block");
      else { setErr(res.error === "ret" ? "Este endereço de retorno não é autorizado para este site." : "Não foi possível verificar agora. Tente novamente."); setPhase("error"); }
    })();
  }, [site]);

  const style = { "--or": cfg.accent, "--r": `${cfg.radius}px` } as CSSProperties;
  return (
    <div className={`shield-wrap${cfg.theme === "light" ? " themed-light" : ""}`} style={style}>
      <ParticleField />
      <main className={`shield-card rise ph-${phase}`}>
        <Logo size={phase === "block" ? 56 : 72} spin={phase === "scan"} />
        {phase === "scan" && (<>
          <h1>{cfg.shield?.title || "Verificando se você é humano"}</h1>
          <p className="muted">{cfg.name ?? "Este site"} precisa verificar a segurança da sua conexão antes de continuar. Isso leva só alguns segundos.</p>
          <ul className="steps-live">{STEPS.map((s, i) => (<li key={s} className={i < step ? "done" : i === step ? "now" : ""}><span>{i < step ? "✓" : i === step ? <i className="hf-spin" /> : "○"}</span>{s}</li>))}</ul>
          <span className="hf-scan big" />
        </>)}
        {phase === "image" && ch && (<><h1>Confirme que você é humano</h1><p className="muted">Seu navegador pareceu incomum. Resolva o desafio para continuar.</p>
          <ImageChallenge c={ch} endpoint="/api/shield/image" onResult={(r) => (r.ok && r.redirect ? done(r.redirect) : (setErr("Resposta incorreta. Recarregue a página para tentar de novo."), setPhase("error")))} /></>)}
        {phase === "ok" && (<>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={asset("check.svg")} className="big-check" alt="" /><h1>Verificação concluída</h1><p className="muted">Redirecionando você para {cfg.name ?? "o site"}…</p></>)}
        {phase === "block" && (<><h1>Acesso negado</h1><p>{cfg.shield?.msg || "Você não tem permissão para acessar este site."}</p><p className="muted">Se você acha que isso é um engano, informe o código abaixo ao administrador do site.</p></>)}
        {phase === "error" && (<><h1>Não foi possível continuar</h1><p className="muted">{err}</p><button className="btn" onClick={() => location.reload()}>Tentar de novo</button></>)}
        <footer className="shield-foot"><span>Evento: <code>{rid || "—"}</code></span><span>Protegido por <b>Human</b><em>flare</em></span></footer>
      </main>
    </div>
  );
}
