"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Wordmark from "@/components/Wordmark";
import Logo from "@/components/Logo";
import Humanflare from "@/components/Humanflare";

export default function Auth() {
  const r = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState(""), [pw, setPw] = useState("");
  const [tok, setTok] = useState<string | null>(null), [wk, setWk] = useState(0);
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false), [google, setGoogle] = useState(false);

  useEffect(() => {
    if (location.search.includes("m=signup")) setMode("signup");
    if (location.search.includes("erro=google")) setErr("Não foi possível entrar com o Google. Tente de novo.");
    fetch("/api/account").then((x) => x.json()).then((j) => setGoogle(!!j.google)).catch(() => {});
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!tok) return setErr("Marque “Sou humano” para continuar.");
    setBusy(true); setErr("");
    const res = await fetch("/api/account", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: mode, email, password: pw, hf: tok }) });
    const j = await res.json().catch(() => ({ ok: false, error: "Falha de conexão." }));
    if (j.ok) return r.push("/dashboard");
    setErr(j.error ?? "Erro inesperado."); setTok(null); setWk((k) => k + 1); setBusy(false); // token é de uso único
  }

  return (
    <div className="auth">
      <aside className="auth-side"><div className="glow" aria-hidden /><div className="float"><Logo size={150} spin /></div><h2>Mais segurança.<br />Uma internet melhor.</h2><p>Gerencie seus sites, personalize o widget e acompanhe cada verificação em um só painel.</p></aside>
      <main className="auth-main">
        <Wordmark />
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={mode === "login"} className={mode === "login" ? "on" : ""} onClick={() => { setMode("login"); setErr(""); }}>Entrar</button>
          <button role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "on" : ""} onClick={() => { setMode("signup"); setErr(""); }}>Criar conta</button>
        </div>
        <form onSubmit={submit} className="form" noValidate>
          <label>E-mail<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label>Senha<input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={pw} onChange={(e) => setPw(e.target.value)} required minLength={mode === "signup" ? 10 : 1} /></label>
          {mode === "signup" && <small className="muted">Use pelo menos 10 caracteres.</small>}
          <Humanflare key={wk} siteKey="pk_internal" onToken={setTok} />
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn big" disabled={busy}>{busy ? "Aguarde…" : mode === "signup" ? "Criar conta" : "Entrar"}</button>
          {google && <button type="button" className="btn ghost big" disabled={!tok} onClick={() => (location.href = `/api/auth/google?hf=${encodeURIComponent(tok!)}`)}>Entrar com Google</button>}
        </form>
      </main>
    </div>
  );
}
