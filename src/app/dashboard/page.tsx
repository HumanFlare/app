"use client";
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import Wordmark from "@/components/Wordmark";
import Snippets from "@/components/Snippets";
import { AreaChart, CountUp, Donut } from "@/components/Charts";
import { DEFAULT_PRESET, type Preset } from "@/lib/hf/preset";

type Day = { day: string; pass: number; image: number; block: number; solved: number };
type SiteV = { key: string; name: string; origins: string[]; preset: Preset; days: Day[] };
type Data = { email: string; sites: SiteV[]; backup: { at: number; mode: string } };

const post = (body: object) => fetch("/api/sites", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
const sum = (days: Day[], f: keyof Omit<Day, "day">) => days.reduce((s, d) => s + d[f], 0);

export default function Dashboard() {
  const r = useRouter();
  const [d, setD] = useState<Data | null>(null), [sel, setSel] = useState(""), [draft, setDraft] = useState<Preset>(DEFAULT_PRESET);
  const [sec, setSec] = useState<{ key: string; secret: string } | null>(null), [msg, setMsg] = useState(""), [name, setName] = useState(""), [dom, setDom] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/dashboard");
    if (res.status === 401) return r.replace("/auth");
    if (!res.ok) return setMsg("Não foi possível carregar o painel.");
    const j: Data = await res.json();
    setD(j); setSel((s) => (j.sites.some((x) => x.key === s) ? s : j.sites[0]?.key ?? ""));
  }, [r]);
  useEffect(() => { load(); }, [load]);

  const site = d?.sites.find((s) => s.key === sel);
  useEffect(() => { if (site) setDraft(site.preset); }, [site?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  const merged = useMemo<Day[]>(() => (d?.sites[0]?.days ?? []).map((x, i) => {
    const at = (f: "pass" | "image" | "block" | "solved") => d!.sites.reduce((n, y) => n + y.days[i][f], 0);
    return { day: x.day, pass: at("pass"), image: at("image"), block: at("block"), solved: at("solved") };
  }), [d]);
  if (!d) return <div className="center"><i className="hf-spin big-spin" />{msg && <p className="err">{msg}</p>}</div>;

  const t = { pass: sum(merged, "pass"), image: sum(merged, "image"), block: sum(merged, "block"), solved: sum(merged, "solved") };
  const total = t.pass + t.image + t.block;
  const kpis: [string, number, string][] = [["Verificações", total, "var(--or)"], ["Aprovadas direto", t.pass, "var(--ok)"], ["Desafios de imagem", t.image, "#ffd08a"], ["Bloqueios", t.block, "var(--err)"]];
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 2500); };

  async function create() {
    const j = await post({ op: "create", name, origin: dom });
    if (!j.ok) return flash(j.error); setName(""); setDom(""); setSec({ key: j.key, secret: j.secret }); setSel(j.key); load();
  }
  async function save() { const j = await post({ op: "preset", key: sel, preset: draft }); flash(j.ok ? "Aparência salva." : j.error); if (j.ok) load(); }
  async function remove() { if (!confirm("Excluir este site? As chaves deixam de funcionar.")) return; await post({ op: "delete", key: sel }); load(); }
  async function logout() { await fetch("/api/account", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "logout" }) }); r.replace("/auth"); }
  const bk = d.backup.at ? `Backup cifrado (${d.backup.mode}) em ${new Date(d.backup.at).toLocaleString("pt-BR")}` : d.backup.mode === "erro" ? "Backup indisponível agora" : "Backup após o primeiro site";
  const pv = { "--or": draft.accent, "--r": `${draft.radius}px` } as CSSProperties;

  return (
    <div className="dash">
      <header className="nav"><Wordmark /><div className="who"><span className="pill" title="Dados do painel salvos criptografados em chunks">{bk}</span><span className="muted">{d.email}</span><button className="btn ghost" onClick={logout}>Sair</button></div></header>
      <main className="dash-main">
        <section className="kpis">{kpis.map(([l, v, c], i) => (<div key={l} className="card kpi rise" style={{ "--d": `${i * 70}ms`, "--c": c } as CSSProperties}><span>{l}</span><strong><CountUp to={v} /></strong><small className="muted">últimos 30 dias</small></div>))}</section>
        <section className="row">
          <div className="card wide"><h3>Verificações por dia</h3>{total ? <AreaChart days={merged} /> : <p className="empty">Os gráficos aparecem assim que o primeiro site receber verificações.</p>}<div className="legend"><i style={{ background: "var(--or)" }} />Total <i style={{ background: "var(--err)" }} />Bloqueios</div></div>
          <div className="card"><h3>Resultados</h3><Donut parts={[{ v: t.pass, c: "var(--ok)" }, { v: t.image, c: "#ffd08a" }, { v: t.block, c: "var(--err)" }]} /><p className="muted center-t">{total ? `${Math.round((t.solved / Math.max(1, t.image)) * 100)}% dos desafios de imagem resolvidos` : "Sem dados ainda"}</p></div>
        </section>

        <section className="card">
          <h3>Seus sites</h3>
          <div className="newsite"><input placeholder="Nome (ex.: Loja principal)" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /><input placeholder="https://seudominio.com" value={dom} onChange={(e) => setDom(e.target.value)} /><button className="btn" onClick={create}>Adicionar site</button></div>
          {sec && <div className="secret" role="status"><b>Guarde a chave secreta agora. Ela não será exibida de novo.</b><code>{sec.secret}</code><button className="btn ghost" onClick={() => setSec(null)}>Já guardei</button></div>}
          {d.sites.length === 0 ? <p className="empty">Adicione seu primeiro site para receber as chaves e o código de integração.</p> :
            <div className="chips">{d.sites.map((s) => (<button key={s.key} className={`chip${s.key === sel ? " on" : ""}`} onClick={() => setSel(s.key)}>{s.name}</button>))}</div>}
        </section>

        {site && (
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
                <div className={`hf hf-idle${draft.theme === "light" ? " hf-light" : ""} preview`} style={pv} aria-label="Pré-visualização"><div className="hf-row"><span className="hf-box" /><span className="hf-label">{draft.label || "Sou humano"}</span><span className="hf-brand"><b>Human</b><em>flare</em></span></div></div>
              </div>
            </div>
            <div className="card"><h3>Chaves</h3><p className="muted">Chave pública</p><code className="key">{site.key}</code><p className="muted">Domínios autorizados</p>{site.origins.map((o) => <code key={o} className="key">{o}</code>)}</div>
          </section>
        )}
        {site && <section className="card"><h3>Código de integração</h3><Snippets siteKey={site.key} base={typeof location !== "undefined" ? location.origin : ""} /></section>}
      </main>
      {msg && <div className="toast" role="status">{msg}</div>}
    </div>
  );
}
