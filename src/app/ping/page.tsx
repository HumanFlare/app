"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Wordmark from "@/components/Wordmark";
import { asset } from "@/lib/assets";

type R = { ok: boolean; at: number; previous: number | null; count: number; ms: number; db: string };
const fmt = (t: number | null) => (t ? new Date(t).toLocaleString("pt-BR") : "—");

/** Única página que a conta de ping enxerga. */
export default function Ping() {
  const [auth, setAuth] = useState<"load" | "no" | "yes">("load"), [r, setR] = useState<R | null>(null);
  const [email, setEmail] = useState(""), [pw, setPw] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);

  const run = useCallback(async () => {
    setBusy(true);
    const res = await fetch("/api/ping");
    if (res.status === 401) { setAuth("no"); return setBusy(false); }
    const j = await res.json().catch(() => null);
    if (j) { setR(j); setAuth("yes"); } else setErr("Não foi possível pingar o banco agora.");
    setBusy(false);
  }, []);
  useEffect(() => { run(); }, [run]);

  async function login(e: FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const res = await fetch("/api/ping/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password: pw }) });
    if (res.ok) return run();
    setErr("Credenciais inválidas."); setBusy(false);
  }

  return (
    <>
      <header className="nav"><Wordmark /></header>
      <main className="pingbox">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="hb" src={asset("heartbeat.svg")} alt="" />
        <h1>Ping do banco</h1>
        {auth === "load" && <div className="card skeleton" style={{ height: 160 }} />}
        {auth === "no" && (
          <form onSubmit={login} className="card form rise">
            <p className="muted">Acesso restrito à conta de ping. Esta conta não abre mais nada no Humanflare.</p>
            <label>E-mail<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required /></label>
            <label>Senha<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required /></label>
            {err && <p className="err" role="alert">{err}</p>}
            <button className="btn" disabled={busy}>{busy ? "Aguarde…" : "Entrar"}</button>
          </form>
        )}
        {auth === "yes" && r && (
          <section className="card rise">
            <p><span className="dot" />{r.ok ? "Banco respondeu e gravou." : "Banco respondeu, mas a leitura não confere."}</p>
            <dl className="kv"><dt>Último ping</dt><dd>{fmt(r.at)}</dd><dt>Ping anterior</dt><dd>{fmt(r.previous)}</dd><dt>Total de pings</dt><dd>{r.count}</dd><dt>Latência</dt><dd>{r.ms} ms</dd><dt>Banco</dt><dd>{r.db}</dd></dl>
            <button className="btn ghost" onClick={run} disabled={busy}>Pingar agora</button>
            <p className="muted" style={{ marginTop: 14 }}>Uma rotina do GitHub Actions faz login aqui todo dia e grava no banco, para o Supabase não pausar por inatividade.</p>
          </section>
        )}
      </main>
    </>
  );
}
