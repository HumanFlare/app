"use client";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { useParams } from "next/navigation";
import Logo from "@/components/Logo";
import Humanflare from "@/components/Humanflare";
import { DEFAULT_PRESET, type Preset } from "@/lib/hf/preset";

type Cfg = Preset & { name?: string; loginOn?: boolean; google?: boolean };

/** Página de login hospedada pelo Humanflare, com a aparência escolhida no painel. */
export default function HostedLogin() {
  const site = useParams<{ site: string }>().site;
  const [cfg, setCfg] = useState<Cfg | null>(null), [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState(""), [pw, setPw] = useState(""), [tok, setTok] = useState<string | null>(null), [wk, setWk] = useState(0);
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`/api/config?sitekey=${encodeURIComponent(site)}`).then((r) => r.json()).then(setCfg).catch(() => setCfg({ ...DEFAULT_PRESET }));
    if (location.search.includes("erro=google")) setErr("Não foi possível entrar com o Google. Tente de novo.");
  }, [site]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!tok) return setErr("Marque “Sou humano” para continuar.");
    setBusy(true); setErr("");
    const res = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ siteKey: site, op: mode, email, password: pw, hf: tok }) });
    const j = await res.json().catch(() => ({ ok: false, error: "Falha de conexão." }));
    if (j.ok) return void (location.href = j.redirect);
    setErr(j.error ?? "Erro inesperado."); setTok(null); setWk((k) => k + 1); setBusy(false);
  }

  if (!cfg) return <div className="login-wrap"><div className="card skeleton" style={{ width: 420, height: 380 }} /></div>;
  const style = { "--or": cfg.accent, "--r": `${cfg.radius}px` } as CSSProperties;
  return (
    <div className={`login-wrap${cfg.theme === "light" ? " themed-light" : ""}`} style={style}>
      <main className="login-card rise">
        <div className="login-head"><Logo size={44} spin /><div><h1>{cfg.name ?? "Entrar"}</h1><p className="muted">Acesso protegido pelo Humanflare</p></div></div>
        {cfg.loginOn === false ? <p className="err">O login não está habilitado para este site.</p> : (<>
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected={mode === "login"} className={mode === "login" ? "on" : ""} onClick={() => { setMode("login"); setErr(""); }}>Entrar</button>
            <button role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "on" : ""} onClick={() => { setMode("signup"); setErr(""); }}>Criar conta</button>
          </div>
          <form onSubmit={submit} className="form" noValidate>
            <label>E-mail<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
            <label>Senha<input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={pw} onChange={(e) => setPw(e.target.value)} required /></label>
            <Humanflare key={wk} siteKey={site} preset={cfg} onToken={setTok} />
            {err && <p className="err" role="alert">{err}</p>}
            <button className="btn big" disabled={busy}>{busy ? "Aguarde…" : mode === "signup" ? "Criar conta" : "Entrar"}</button>
            {cfg.google && <button type="button" className="btn ghost big" disabled={!tok} onClick={() => (location.href = `/api/login/google?site=${encodeURIComponent(site)}&hf=${encodeURIComponent(tok!)}`)}>Entrar com Google</button>}
          </form>
        </>)}
      </main>
    </div>
  );
}
