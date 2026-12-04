"use client";
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import Wordmark from "@/components/Wordmark";
import Snippets from "@/components/Snippets";
import Humanflare from "@/components/Humanflare";
import { AreaChart, CountUp, Donut, Spark } from "@/components/Charts";
import { DEFAULT_PRESET, type Preset } from "@/lib/hf/preset";
import type { Level } from "@/lib/hf/score";

const F = ["pass", "image", "block", "solved", "login"] as const;
type Field = (typeof F)[number];
type Day = { day: string } & Record<Field, number>;
type SiteV = { key: string; name: string; origins: string[]; preset: Preset; level: Level; login: { on: boolean; redirect: string; google: boolean }; days: Day[] };
type Data = { email: string; sites: SiteV[]; backup: { at: number; mode: string } };
const LEVELS: [Level, string, string][] = [["relaxed", "Relaxado", "Menos desafios. Bom para blogs e formulários simples."], ["balanced", "Equilibrado", "Recomendado para a maioria dos sites."], ["strict", "Estrito", "Mais desafios. Para login, checkout e alvos de ataque."]];

const post = (body: object) => fetch("/api/sites", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
const sum = (days: Day[], f: Field) => days.reduce((s, d) => s + d[f], 0);

export default function Dashboard() {
  const r = useRouter();
  const [d, setD] = useState<Data | null>(null), [sel, setSel] = useState(""), [draft, setDraft] = useState<Preset>(DEFAULT_PRESET);
  const [sec, setSec] = useState<{ key: string; secret: string } | null>(null), [msg, setMsg] = useState(""), [name, setName] = useState(""), [dom, setDom] = useState(""), [more, setMore] = useState("");
  const [lg, setLg] = useState({ on: false, redirect: "", gid: "", gsec: "" });

  const load = useCallback(async () => {
    const res = await fetch("/api/dashboard");
    if (res.status === 401) return r.replace("/auth");
    if (!res.ok) return setMsg("Não foi possível carregar o painel.");
    const j: Data = await res.json();
    setD(j); setSel((s) => (j.sites.some((x) => x.key === s) ? s : j.sites[0]?.key ?? ""));
  }, [r]);
  useEffect(() => { load(); }, [load]);

  const site = d?.sites.find((s) => s.key === sel);
  useEffect(() => { if (site) { setDraft(site.preset); setLg({ on: site.login.on, redirect: site.login.redirect, gid: "", gsec: "" }); } }, [site?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  const merged = useMemo<Day[]>(() => (d?.sites[0]?.days ?? []).map((x, i) => {
    const at = (f: Field) => d!.sites.reduce((n, y) => n + y.days[i][f], 0);
    return { day: x.day, pass: at("pass"), image: at("image"), block: at("block"), solved: at("solved"), login: at("login") };
  }), [d]);

  if (!d) return (<div className="dash"><header className="nav"><Wordmark /></header><main className="dash-main"><div className="kpis">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="card skeleton" style={{ height: 118 }} />)}</div><div className="card skeleton" style={{ height: 260 }} />{msg && <p className="err">{msg}</p>}</main></div>);

  const t = { pass: sum(merged, "pass"), image: sum(merged, "image"), block: sum(merged, "block"), solved: sum(merged, "solved"), login: sum(merged, "login") };
  const total = t.pass + t.image + t.block, rate = total ? Math.round(((t.pass + t.solved) / total) * 100) : 0;
  const peak = Math.max(1, ...merged.map((x) => x.pass + x.image + x.block));
  const kpis: [string, number, string, string][] = [["Verificações", total, "var(--or)", ""], ["Humanos aprovados", rate, "var(--ok)", "%"], ["Aprovadas direto", t.pass, "var(--ok)", ""], ["Desafios de imagem", t.image, "#ffd08a", ""], ["Bloqueios", t.block, "var(--err)", ""], ["Logins Humanflare", t.login, "#7aa2ff", ""]];
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 2600); };
  const origin = typeof location !== "undefined" ? location.origin : "";

  async function create() { const j = await post({ op: "create", name, origin: dom }); if (!j.ok) return flash(j.error); setName(""); setDom(""); setSec({ key: j.key, secret: j.secret }); setSel(j.key); load(); }
  async function save() { const j = await post({ op: "preset", key: sel, preset: draft }); flash(j.ok ? "Aparência salva." : j.error); if (j.ok) load(); }
  async function setLevel(level: Level) { const j = await post({ op: "level", key: sel, level }); flash(j.ok ? "Sensibilidade atualizada." : j.error); if (j.ok) load(); }
  async function addOrigin() { const j = await post({ op: "origin", key: sel, origin: more }); flash(j.ok ? "Domínio adicionado." : j.error); if (j.ok) { setMore(""); load(); } }
  async function saveLogin() { const j = await post({ op: "login", key: sel, on: lg.on, redirect: lg.redirect, gid: site!.login.google && !lg.gid ? undefined : lg.gid, gsecret: lg.gsec }); flash(j.ok ? "Login salvo." : j.error); if (j.ok) { setLg({ ...lg, gsec: "" }); load(); } }
  async function remove() { if (!confirm("Excluir este site? As chaves deixam de funcionar.")) return; await post({ op: "delete", key: sel }); load(); }
  async function logout() { await fetch("/api/account", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "logout" }) }); r.replace("/auth"); }

  const used = site ? sum(site.days, "pass") + sum(site.days, "image") + sum(site.days, "block") : 0;
  const health: [string, boolean][] = site ? [["Domínio autorizado", site.origins.length > 0], ["Aparência personalizada", JSON.stringify(site.preset) !== JSON.stringify(DEFAULT_PRESET)], ["Primeira verificação recebida", used > 0], ["Login Humanflare ativo", site.login.on], ["Backup cifrado feito", d.backup.at > 0]] : [];
  const hs = health.length ? Math.round((health.filter((h) => h[1]).length / health.length) * 100) : 0;
  const bk = d.backup.at ? `Backup cifrado (${d.backup.mode}) em ${new Date(d.backup.at).toLocaleString("pt-BR")}` : d.backup.mode === "erro" ? "Backup indisponível agora" : "Backup após o primeiro site";

  return (
    <div className="dash">
      <header className="nav"><Wordmark /><div className="who"><span className="pill" title="Dados do painel salvos criptografados em chunks">{bk}</span><button className="btn ghost" onClick={load}>Atualizar</button><span className="muted">{d.email}</span><button className="btn ghost" onClick={logout}>Sair</button></div></header>
      <main className="dash-main">
        <section className="kpis">{kpis.map(([l, v, c, sf], i) => (<div key={l} className="card kpi rise" style={{ "--d": `${i * 70}ms`, "--c": c } as CSSProperties}><span>{l}</span><strong><CountUp to={v} suffix={sf} /></strong><small className="muted">últimos 30 dias</small></div>))}</section>
        <section className="row">
          <div className="card wide"><h3>Verificações por dia</h3>{total ? <AreaChart days={merged} /> : <p className="empty">Os gráficos aparecem assim que o primeiro site receber verificações.</p>}
            <div className="heat" aria-label="Atividade dos últimos 30 dias">{merged.map((x, i) => { const v = x.pass + x.image + x.block; return <i key={x.day} title={`${x.day}: ${v}`} style={{ "--a": v / peak, "--d": `${i * 22}ms` } as CSSProperties} />; })}</div>
            <div className="legend"><i style={{ background: "var(--or)" }} />Total <i style={{ background: "var(--err)" }} />Bloqueios</div></div>
          <div className="card"><h3>Resultados</h3><Donut parts={[{ v: t.pass, c: "var(--ok)" }, { v: t.image, c: "#ffd08a" }, { v: t.block, c: "var(--err)" }]} /><p className="muted center-t">{total ? `${Math.round((t.solved / Math.max(1, t.image)) * 100)}% dos desafios de imagem resolvidos` : "Sem dados ainda"}</p></div>
        </section>

        <section className="card">
          <h3>Seus sites</h3>
          <div className="newsite"><input placeholder="Nome (ex.: Loja principal)" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /><input placeholder="https://seudominio.com" value={dom} onChange={(e) => setDom(e.target.value)} /><button className="btn" onClick={create}>Adicionar site</button></div>
          {sec && <div className="secret" role="status"><b>Guarde a chave secreta agora. Ela não será exibida de novo.</b><code>{sec.secret}</code><button className="btn ghost" onClick={() => setSec(null)}>Já guardei</button></div>}
          {d.sites.length === 0 ? <p className="empty">Adicione seu primeiro site para receber as chaves e o código de integração.</p> :
            <div className="chips">{d.sites.map((s) => (<button key={s.key} className={`chip${s.key === sel ? " on" : ""}`} onClick={() => setSel(s.key)}>{s.name}<Spark values={s.days.map((x) => x.pass + x.image + x.block)} /></button>))}</div>}
        </section>

        {site && (<>
          <section className="row">
            <div className="card wide">
              <h3>Aparência do widget</h3>
              <div className="custom">
                <div className="fields">
                  <label>Cor de destaque<input type="color" value={draft.accent} onChange={(e) => setDraft({ ...draft, accent: e.target.value })} /></label>
                  <label>Tema<select value={draft.theme} onChange={(e) => setDraft({ ...draft, theme: e.target.value as Preset["theme"] })}><option value="dark">Escuro</option><option value="light">Claro</option></select></label>
                  <label>Arredondamento ({draft.radius}px)<input type="range" min={0} max={24} value={draft.radius} onChange={(e) => setDraft({ ...draft, radius: Number(e.target.value) })} /></label>
                  <label>Texto<input value={draft.label} maxLength={40} onChange={(e) => setDraft({ ...draft, label: e.target.value })} /></label>
                  <div className="cta"><button className="btn" onClick={save}>Salvar aparência</button><button className="btn ghost danger" onClick={remove}>Excluir site</button></div>
                </div>
                <div className="preview"><Humanflare key={`${site.key}${draft.accent}${draft.theme}${draft.radius}${draft.label}`} siteKey={site.key} preset={draft} /><small className="muted">Widget real: testes aqui entram nas estatísticas.</small></div>
              </div>
            </div>
            <div className="card"><h3>Saúde da integração</h3><div className="ring-wrap"><svg viewBox="0 0 100 100" className="ring"><circle cx="50" cy="50" r="40" pathLength={100} className="ring-bg" /><circle cx="50" cy="50" r="40" pathLength={100} className="ring-fg" strokeDasharray={`${hs} 100`} /></svg><strong><CountUp to={hs} suffix="%" /></strong></div><ul className="checks">{health.map(([l, ok]) => (<li key={l} className={ok ? "ok" : ""}>{ok ? "✓" : "○"} {l}</li>))}</ul></div>
          </section>
          <section className="row">
            <div className="card wide"><h3>Sensibilidade</h3><div className="levels">{LEVELS.map(([k, l, x]) => (<button key={k} className={`level${site.level === k ? " on" : ""}`} onClick={() => setLevel(k)}><b>{l}</b><span>{x}</span></button>))}</div></div>
            <div className="card"><h3>Chaves</h3><p className="muted">Chave pública</p><code className="key">{site.key}</code><p className="muted">Domínios autorizados</p>{site.origins.map((o) => <code key={o} className="key">{o}</code>)}<div className="two"><input placeholder="https://outro.com" value={more} onChange={(e) => setMore(e.target.value)} /><button className="btn ghost" onClick={addOrigin}>Adicionar</button></div></div>
          </section>
          <section className="card">
            <h3>Login Humanflare</h3>
            <p className="muted">O Humanflare faz o login por você: e-mail e senha guardados com hash, e o botão do Google só aparece se você configurar as chaves abaixo.</p>
            <label className="toggle"><input type="checkbox" checked={lg.on} onChange={(e) => setLg({ ...lg, on: e.target.checked })} />Ativar login hospedado</label>
            <div className="fields2">
              <label>Endereço de retorno (domínio autorizado)<input placeholder={`${site.origins[0]}/auth/callback`} value={lg.redirect} onChange={(e) => setLg({ ...lg, redirect: e.target.value })} /></label>
              <label>Google Client ID (opcional)<input placeholder={site.login.google ? "Já configurado. Deixe vazio para manter." : "xxxx.apps.googleusercontent.com"} value={lg.gid} onChange={(e) => setLg({ ...lg, gid: e.target.value })} /></label>
              <label>Google Client Secret (opcional)<input type="password" placeholder={site.login.google ? "•••••• guardado cifrado" : ""} value={lg.gsec} onChange={(e) => setLg({ ...lg, gsec: e.target.value })} autoComplete="off" /></label>
            </div>
            <p className="muted">No Google Cloud, cadastre este URI de redirecionamento: <code className="key">{origin}/api/login/google/callback</code></p>
            <p className="muted">Página de login do seu site: <code className="key">{origin}/login/{site.key}</code></p>
            <button className="btn" onClick={saveLogin}>Salvar login</button>
          </section>
          <section className="card"><h3>Código de integração</h3><Snippets siteKey={site.key} base={origin} /></section>
        </>)}
      </main>
      {msg && <div className="toast" role="status">{msg}</div>}
    </div>
  );
}
