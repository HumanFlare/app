"use client";
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import Wordmark from "@/components/Wordmark";
import Snippets from "@/components/Snippets";
import Humanflare from "@/components/Humanflare";
import { AreaChart, CountUp, Donut, Spark } from "@/components/Charts";
import { DEFAULT_PRESET, type Preset } from "@/lib/hf/preset";
import type { Level } from "@/lib/hf/score";
import { DEFAULT_WAF, WAF_RULES, type Waf } from "@/lib/hf/waf";
import { CDN_TTLS, DEFAULT_CDN, type Cdn } from "@/lib/hf/cdn-config";
import { DEFAULT_SHIELD, TTLS, type Ev, type Rule, type Shield } from "@/lib/hf/shield";

const F = ["pass", "image", "block", "solved", "login", "cdn", "cdnerr", "waf"] as const;
type Field = (typeof F)[number];
type Day = { day: string } & Record<Field, number>;
type SiteV = { key: string; name: string; origins: string[]; preset: Preset; level: Level; shield: Shield; waf: Waf; cdn: Cdn; domains: { host: string; ok: boolean; name: string; value: string }[]; login: { on: boolean; redirect: string; google: boolean }; days: Day[] };
type Data = { email: string; sites: SiteV[]; backup: { at: number; mode: string } };
const LEVELS: [Level, string, string][] = [["relaxed", "Relaxado", "Menos desafios. Bom para blogs e formulários simples."], ["balanced", "Equilibrado", "Recomendado para a maioria dos sites."], ["strict", "Estrito", "Mais desafios. Para login, checkout e alvos de ataque."]];

const MODES: [Shield["mode"], string, string][] = [["off", "Desativado", "Sem página de verificação. Só o widget nos formulários."], ["managed", "Gerenciado", "Inteligente: passa quem parece humano, desafia o duvidoso e bloqueia o claramente robô."], ["strict", "Estrito", "Mais desafios para tráfego duvidoso."], ["attack", "Sob ataque", "Todos passam por uma verificação de 5 segundos antes de entrar."]];
const OPS: Record<Rule["field"], Rule["op"][]> = { ip: ["eq", "cidr"], country: ["eq"], path: ["eq", "startsWith", "contains"], ua: ["contains", "eq"] };
const FL: Record<Rule["field"], string> = { ip: "IP ou faixa", country: "País (ex.: BR)", path: "Caminho", ua: "User-Agent" };
const OL: Record<Rule["op"], string> = { eq: "é igual a", contains: "contém", startsWith: "começa com", cidr: "está na faixa" };
const AL: Record<Rule["action"], string> = { allow: "Permitir", block: "Bloquear", challenge: "Desafiar" };
const ACT: Record<Ev["act"], [string, string]> = { pass: ["Passou", "var(--ok)"], image: ["Desafio", "#ffd08a"], block: ["Bloqueado", "var(--err)"], solved: ["Resolvido", "#7aa2ff"] };
type EvData = { events: Ev[]; reasons: [string, number][]; countries: [string, number][] };

const post = (body: object) => fetch("/api/sites", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
const sum = (days: Day[], f: Field) => days.reduce((s, d) => s + d[f], 0);

export default function Dashboard() {
  const r = useRouter();
  const [d, setD] = useState<Data | null>(null), [sel, setSel] = useState(""), [draft, setDraft] = useState<Preset>(DEFAULT_PRESET);
  const [sec, setSec] = useState<{ key: string; secret: string } | null>(null), [msg, setMsg] = useState(""), [name, setName] = useState(""), [dom, setDom] = useState(""), [more, setMore] = useState("");
  const [lg, setLg] = useState({ on: false, redirect: "", gid: "", gsec: "" });
  const [wf, setWf] = useState<Waf>(DEFAULT_WAF), [cd, setCd] = useState<Cdn>(DEFAULT_CDN), [dn, setDn] = useState(""), [pp, setPp] = useState(""), [cr, setCr] = useState({ prefix: "", ttl: 86400 });
  const [sh, setSh] = useState<Shield>(DEFAULT_SHIELD), [ev, setEv] = useState<EvData | null>(null);
  const [rf, setRf] = useState<Pick<Rule, "field" | "op" | "value" | "action">>({ field: "country", op: "eq", value: "", action: "block" });
  const loadEv = useCallback(async (k: string) => { const res = await fetch(`/api/shield/events?site=${encodeURIComponent(k)}`); if (res.ok) setEv(await res.json()); }, []);

  const load = useCallback(async () => {
    const res = await fetch("/api/dashboard");
    if (res.status === 401) return r.replace("/auth");
    if (!res.ok) return setMsg("Não foi possível carregar o painel.");
    const j: Data = await res.json();
    setD(j); setSel((s) => (j.sites.some((x) => x.key === s) ? s : j.sites[0]?.key ?? ""));
  }, [r]);
  useEffect(() => { load(); }, [load]);

  const site = d?.sites.find((s) => s.key === sel);
  useEffect(() => { if (site) { setDraft(site.preset); setLg({ on: site.login.on, redirect: site.login.redirect, gid: "", gsec: "" }); setSh(site.shield); setCd(site.cdn); setWf(site.waf); loadEv(site.key); } }, [site?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  const merged = useMemo<Day[]>(() => (d?.sites[0]?.days ?? []).map((x, i) => {
    const at = (f: Field) => d!.sites.reduce((n, y) => n + y.days[i][f], 0);
    return Object.fromEntries([["day", x.day], ...F.map((f) => [f, at(f)])]) as Day;
  }), [d]);

  if (!d) return (<div className="dash"><header className="nav"><Wordmark /></header><main className="dash-main"><div className="kpis">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="card skeleton" style={{ height: 118 }} />)}</div><div className="card skeleton" style={{ height: 260 }} />{msg && <p className="err">{msg}</p>}</main></div>);

  const t = { pass: sum(merged, "pass"), image: sum(merged, "image"), block: sum(merged, "block"), solved: sum(merged, "solved"), login: sum(merged, "login"), cdn: sum(merged, "cdn"), waf: sum(merged, "waf") };
  const total = t.pass + t.image + t.block, rate = total ? Math.round(((t.pass + t.solved) / total) * 100) : 0;
  const peak = Math.max(1, ...merged.map((x) => x.pass + x.image + x.block));
  const kpis: [string, number, string, string][] = [["Verificações", total, "var(--or)", ""], ["Humanos aprovados", rate, "var(--ok)", "%"], ["Aprovadas direto", t.pass, "var(--ok)", ""], ["Desafios de imagem", t.image, "#ffd08a", ""], ["Bloqueios", t.block, "var(--err)", ""], ["Logins Humanflare", t.login, "#7aa2ff", ""], ["CDN: chegadas à origem", t.cdn, "#b48cff", ""], ["WAF: detecções", t.waf, "var(--err)", ""]];
  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(""), 2600); };
  const origin = typeof location !== "undefined" ? location.origin : "";

  async function create() { const j = await post({ op: "create", name, origin: dom }); if (!j.ok) return flash(j.error); setName(""); setDom(""); setSec({ key: j.key, secret: j.secret }); setSel(j.key); load(); }
  async function save() { const j = await post({ op: "preset", key: sel, preset: draft }); flash(j.ok ? "Aparência salva." : j.error); if (j.ok) load(); }
  async function setLevel(level: Level) { const j = await post({ op: "level", key: sel, level }); flash(j.ok ? "Sensibilidade atualizada." : j.error); if (j.ok) load(); }
  async function addOrigin() { const j = await post({ op: "origin", key: sel, origin: more }); flash(j.ok ? "Domínio adicionado." : j.error); if (j.ok) { setMore(""); load(); } }
  async function saveLogin() { const j = await post({ op: "login", key: sel, on: lg.on, redirect: lg.redirect, gid: site!.login.google && !lg.gid ? undefined : lg.gid, gsecret: lg.gsec }); flash(j.ok ? "Login salvo." : j.error); if (j.ok) { setLg({ ...lg, gsec: "" }); load(); } }
  async function saveShield() { const j = await post({ op: "shield", key: sel, shield: sh }); flash(j.ok ? "Escudo salvo." : j.error); if (j.ok) { setSh(j.shield); load(); } }
  const addRule = () => { if (!rf.value.trim()) return flash("Informe o valor da regra."); setSh({ ...sh, rules: [...sh.rules, { id: Math.random().toString(16).slice(2, 10), action: rf.action, field: rf.field, op: rf.op, value: rf.value.trim() }] }); setRf({ ...rf, value: "" }); };
  async function saveWaf() { const j = await post({ op: "waf", key: sel, waf: wf }); flash(j.ok ? "WAF salvo." : j.error); if (j.ok) { setWf(j.waf); load(); } }
  async function addDomain() { const j = await post({ op: "domain-add", key: sel, host: dn }); flash(j.ok ? "Domínio adicionado. Crie o registro TXT e clique em Verificar." : j.error); if (j.ok) { setDn(""); load(); } }
  async function verifyDomain(host: string) { const j = await post({ op: "domain-verify", key: sel, host }); flash(j.verified ? "Domínio verificado." : j.ok ? "Registro TXT ainda não encontrado. A propagação do DNS pode levar alguns minutos." : j.error); load(); }
  async function removeDomain(host: string) { await post({ op: "domain-remove", key: sel, host }); load(); }
  async function saveCdn() { const j = await post({ op: "cdn", key: sel, cdn: cd }); flash(j.ok ? "CDN salvo." : j.error); if (j.ok) { setCd(j.cdn); load(); } }
  async function purge(op: "zone" | "paths") { const res = await fetch("/api/cdn/purge", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: sel, op, paths: pp.split(/[\s,]+/).filter(Boolean) }) }).then((r) => r.json()); flash(res.note ?? res.error ?? "Feito."); }
  async function revoke() { const j = await post({ op: "cdn-revoke", key: sel }); flash(j.ok ? "URLs assinadas anteriores foram invalidadas." : j.error); }
  const addCdnRule = () => { if (!cr.prefix.startsWith("/")) return flash("O prefixo começa com /, por exemplo /img/."); setCd({ ...cd, rules: [...cd.rules, { id: Math.random().toString(16).slice(2, 10), prefix: cr.prefix.trim(), ttl: cr.ttl }] }); setCr({ ...cr, prefix: "" }); };
  async function remove() { if (!confirm("Excluir este site? As chaves deixam de funcionar.")) return; await post({ op: "delete", key: sel }); load(); }
  async function logout() { await fetch("/api/account", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "logout" }) }); r.replace("/auth"); }

  const used = site ? sum(site.days, "pass") + sum(site.days, "image") + sum(site.days, "block") : 0;
  const health: [string, boolean][] = site ? [["Domínio autorizado", site.origins.length > 0], ["Aparência personalizada", JSON.stringify(site.preset) !== JSON.stringify(DEFAULT_PRESET)], ["Primeira verificação recebida", used > 0], ["WAF ativo", site.waf.mode !== "off"], ["Domínio verificado", site.domains.some((x) => x.ok)], ["CDN ativa", site.cdn.on], ["Escudo de verificação ativo", site.shield.mode !== "off"], ["Login Humanflare ativo", site.login.on], ["Backup cifrado feito", d.backup.at > 0]] : [];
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
                  <label>Modo do widget<select value={draft.mode} onChange={(e) => setDraft({ ...draft, mode: e.target.value as Preset["mode"] })}><option value="checkbox">Caixa “Sou humano”</option><option value="auto">Automático (verifica sozinho)</option></select></label>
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
            <h3>WAF</h3>
            <p className="muted">Regras gerenciadas contra injeção de SQL, XSS, travessia de diretórios e injeção de comando. Inspeciona o caminho e a query no CDN e no escudo, e o que o seu backend enviar para a API. É uma proteção de base por padrões: não substitui o conjunto completo OWASP CRS, e quem conhece as regras pode tentar contorná-las.</p>
            <div className="levels">{([["off", "Desativado", "Não inspeciona nada."], ["log", "Só registrar", "Detecta e grava no painel, sem bloquear. Comece por aqui."], ["block", "Bloquear", "Recusa a requisição com 403."]] as [Waf["mode"], string, string][]).map(([k, l, x]) => (<button key={k} className={`level${wf.mode === k ? " on" : ""}`} onClick={() => setWf({ ...wf, mode: k })}><b>{l}</b><span>{x}</span></button>))}</div>
            <div className="fields2"><label>Sensibilidade<select value={wf.level} onChange={(e) => setWf({ ...wf, level: Number(e.target.value) as Waf["level"] })}><option value={1}>1 · Baixa (assinaturas específicas)</option><option value={2}>2 · Média (recomendado)</option><option value={3}>3 · Alta (mais falsos positivos)</option></select></label></div>
            <h4>Regras <small className="muted">desmarque as que causarem falso positivo</small></h4>
            <ul className="rules">{WAF_RULES.map((r) => (<li key={r.id}><label className="toggle" style={{ margin: 0, flex: 1 }}><input type="checkbox" checked={!wf.off.includes(r.id)} onChange={(e) => setWf({ ...wf, off: e.target.checked ? wf.off.filter((x) => x !== r.id) : [...wf.off, r.id] })} />{r.name}</label><span className="act" style={{ "--c": r.level === 1 ? "var(--ok)" : r.level === 2 ? "#ffd08a" : "var(--err)" } as CSSProperties}>nível {r.level}</span></li>))}</ul>
            <button className="btn" onClick={saveWaf}>Salvar WAF</button>
          </section>
          <section className="card">
            <h3>Domínios verificados</h3>
            <p className="muted">Prove que o domínio é seu criando um registro TXT no DNS. Só origens de domínios verificados podem ser usadas no CDN (subdomínios de um domínio verificado também valem).</p>
            <div className="two"><input placeholder="joaoricardo.space ou cdn.joaoricardo.space" value={dn} onChange={(e) => setDn(e.target.value)} /><button className="btn" onClick={addDomain}>Adicionar domínio</button></div>
            {site.domains.length === 0 ? <p className="empty">Nenhum domínio ainda.</p> : <ul className="rules" style={{ marginTop: 12 }}>{site.domains.map((dm) => (<li key={dm.host}><span className="act" style={{ "--c": dm.ok ? "var(--ok)" : "#ffd08a" } as CSSProperties}>{dm.ok ? "Verificado" : "Pendente"}</span><span><code>{dm.host}</code>{!dm.ok && <small className="muted" style={{ display: "block" }}>Crie um registro <b>TXT</b> em <code>{dm.name}</code> com o valor <code>{dm.value}</code></small>}</span>{!dm.ok && <button className="btn ghost" onClick={() => verifyDomain(dm.host)}>Verificar agora</button>}<button className="btn ghost" onClick={() => removeDomain(dm.host)}>Remover</button></li>))}</ul>}
          </section>
          <section className="card">
            <h3>CDN</h3>
            <p className="muted">Entrega os arquivos da sua origem pela rede da Vercel, com regras de cache, URLs assinadas e limpeza de cache. A rede é a da Vercel: o Humanflare não tem presença própria em várias regiões.</p>
            <label className="toggle"><input type="checkbox" checked={cd.on} onChange={(e) => setCd({ ...cd, on: e.target.checked })} />Ativar CDN</label>
            <div className="fields2">
              <label>Origem (domínio verificado, https)<input placeholder="https://assets.seudominio.com" value={cd.origin} onChange={(e) => setCd({ ...cd, origin: e.target.value })} /></label>
              <label>Tempo de cache padrão<select value={cd.ttl} onChange={(e) => setCd({ ...cd, ttl: Number(e.target.value) })}>{CDN_TTLS.map(([t, l]) => <option key={t} value={t}>{l}</option>)}</select></label>
              <label>CORS<select value={cd.cors} onChange={(e) => setCd({ ...cd, cors: e.target.value as Cdn["cors"] })}><option value="">Sem cabeçalho CORS</option><option value="*">Permitir qualquer site (*)</option></select></label>
            </div>
            <label className="toggle"><input type="checkbox" checked={cd.signed} onChange={(e) => setCd({ ...cd, signed: e.target.checked })} />Exigir URL assinada (arquivos privados, com prazo de validade)</label>
            <h4>Regras de cache por caminho <small className="muted">vale o prefixo mais específico</small></h4>
            {cd.rules.length > 0 && <ul className="rules">{cd.rules.map((r) => (<li key={r.id}><span className="act" style={{ "--c": "#7aa2ff" } as CSSProperties}>{CDN_TTLS.find(([t]) => t === r.ttl)?.[1] ?? `${r.ttl}s`}</span><span><code>{r.prefix}</code></span><button className="btn ghost" onClick={() => setCd({ ...cd, rules: cd.rules.filter((x) => x.id !== r.id) })}>Remover</button></li>))}</ul>}
            <div className="two"><input placeholder="/img/" value={cr.prefix} onChange={(e) => setCr({ ...cr, prefix: e.target.value })} /><select value={cr.ttl} onChange={(e) => setCr({ ...cr, ttl: Number(e.target.value) })}>{CDN_TTLS.map(([t, l]) => <option key={t} value={t}>{l}</option>)}</select></div>
            <button className="btn ghost" style={{ margin: "8px 0 12px" }} onClick={addCdnRule}>Adicionar regra</button>
            <p className="muted">URL pública: <code className="key">{origin}/cdn/{site.key}/caminho/arquivo.png</code></p>
            <div className="cta"><button className="btn" onClick={saveCdn}>Salvar CDN</button><button className="btn ghost" onClick={() => purge("zone")}>Limpar cache da zona</button><button className="btn ghost" onClick={revoke}>Revogar URLs assinadas</button></div>
            <div className="two" style={{ marginTop: 10 }}><input placeholder="/img/logo.png, /css/app.css" value={pp} onChange={(e) => setPp(e.target.value)} /><button className="btn ghost" onClick={() => purge("paths")}>Limpar caminhos</button></div>
            <p className="muted" style={{ marginTop: 12 }}>O painel conta as requisições que chegam à origem (cache MISS ou sem cache). Respostas servidas direto pela borda da Vercel não passam pelo Humanflare e por isso não são contadas; o cabeçalho <code>x-vercel-cache</code> da resposta mostra HIT ou MISS. A limpeza usa a API da Vercel e precisa de <code>VERCEL_API_TOKEN</code> e <code>VERCEL_PROJECT_ID</code> no servidor.</p>
          </section>
          <section className="card">
            <h3>Escudo de verificação</h3>
            <p className="muted">Como o “Verificando se você é humano” da Cloudflare: o visitante passa por uma verificação automática antes de entrar no seu site. Instale o código da aba “Escudo” e escolha o modo.</p>
            <div className="levels four">{MODES.map(([k, l, x]) => (<button key={k} className={`level${sh.mode === k ? " on" : ""}`} onClick={() => setSh({ ...sh, mode: k })}><b>{l}</b><span>{x}</span></button>))}</div>
            <div className="fields2">
              <label>Passagem do desafio (quanto tempo vale)<select value={sh.ttl} onChange={(e) => setSh({ ...sh, ttl: Number(e.target.value) })}>{TTLS.map(([t, l]) => <option key={t} value={t}>{l}</option>)}</select></label>
              <label>Limite por IP (requisições)<input type="number" min={1} max={1000} value={sh.rate.max} onChange={(e) => setSh({ ...sh, rate: { ...sh.rate, max: Number(e.target.value) } })} /></label>
              <label>Janela do limite (segundos)<input type="number" min={10} max={3600} value={sh.rate.win} onChange={(e) => setSh({ ...sh, rate: { ...sh.rate, win: Number(e.target.value) } })} /></label>
            </div>
            <div className="fields2">
              <label>Título da página de verificação<input maxLength={80} placeholder="Verificando se você é humano" value={sh.title} onChange={(e) => setSh({ ...sh, title: e.target.value })} /></label>
              <label className="span2">Mensagem de acesso negado<input maxLength={200} placeholder="Você não tem permissão para acessar este site." value={sh.msg} onChange={(e) => setSh({ ...sh, msg: e.target.value })} /></label>
            </div>
            <label className="toggle"><input type="checkbox" checked={sh.bic} onChange={(e) => setSh({ ...sh, bic: e.target.checked })} />Verificação de integridade do navegador (scripts, navegadores sem interface e cabeçalhos suspeitos)</label>
            <h4>Regras personalizadas <small className="muted">a primeira que combinar decide</small></h4>
            {sh.rules.length === 0 ? <p className="muted">Nenhuma regra. Exemplo: bloquear um país, permitir o IP do escritório ou desafiar um caminho como /admin.</p> :
              <ul className="rules">{sh.rules.map((r) => (<li key={r.id}><span className="act" style={{ "--c": r.action === "allow" ? "var(--ok)" : r.action === "block" ? "var(--err)" : "#ffd08a" } as CSSProperties}>{AL[r.action]}</span><span>{FL[r.field]} {OL[r.op]} <code>{r.value}</code></span><button className="btn ghost" onClick={() => setSh({ ...sh, rules: sh.rules.filter((x) => x.id !== r.id) })} aria-label="Remover regra">Remover</button></li>))}</ul>}
            <div className="rule-form">
              <select value={rf.field} onChange={(e) => { const f = e.target.value as Rule["field"]; setRf({ ...rf, field: f, op: OPS[f][0] }); }}>{(Object.keys(FL) as Rule["field"][]).map((f) => <option key={f} value={f}>{FL[f]}</option>)}</select>
              <select value={rf.op} onChange={(e) => setRf({ ...rf, op: e.target.value as Rule["op"] })}>{OPS[rf.field].map((o) => <option key={o} value={o}>{OL[o]}</option>)}</select>
              <input placeholder={rf.field === "country" ? "BR" : rf.field === "ip" ? "203.0.113.0/24" : rf.field === "path" ? "/admin" : "bot"} value={rf.value} onChange={(e) => setRf({ ...rf, value: e.target.value })} />
              <select value={rf.action} onChange={(e) => setRf({ ...rf, action: e.target.value as Rule["action"] })}>{(Object.keys(AL) as Rule["action"][]).map((a) => <option key={a} value={a}>{AL[a]}</option>)}</select>
              <button className="btn ghost" onClick={addRule}>Adicionar regra</button>
            </div>
            <div className="cta"><button className="btn" onClick={saveShield}>Salvar escudo</button><a className="btn ghost" target="_blank" rel="noreferrer" href={`/shield/${site.key}?ret=${encodeURIComponent((site.origins[0] ?? origin) + "/")}`}>Testar página de verificação</a></div>
          </section>
          <section className="row">
            <div className="card wide"><h3>Eventos de segurança <button className="btn ghost sm" onClick={() => loadEv(site.key)}>Atualizar</button></h3>
              {!ev || ev.events.length === 0 ? <p className="empty">Nenhum evento ainda. Abra “Testar página de verificação” para gerar o primeiro.</p> :
                <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Hora</th><th>Evento (Ray ID)</th><th>Ação</th><th>Motivos</th><th>País</th><th>Caminho</th></tr></thead><tbody>{ev.events.map((e, i) => (<tr key={e.ray + e.t} style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}><td>{new Date(e.t).toLocaleTimeString("pt-BR")}</td><td><code>{e.ray}</code></td><td><span className="act" style={{ "--c": ACT[e.act][1] } as CSSProperties}>{ACT[e.act][0]}</span></td><td>{e.why.map((w) => <i key={w} className="why">{w.replace(/_/g, " ")}</i>)}</td><td>{e.cc || "?"}</td><td><code>{e.path}</code></td></tr>))}</tbody></table></div>}
            </div>
            <div className="card"><h3>Por que desafiaram</h3>{(ev?.reasons ?? []).length === 0 ? <p className="muted">Sem dados.</p> : ev!.reasons.map(([k, n]) => (<div key={k} className="bar"><span>{k.replace(/_/g, " ")}</span><i style={{ "--w": `${(n / ev!.reasons[0][1]) * 100}%` } as CSSProperties} /><b>{n}</b></div>))}
              <h3 style={{ marginTop: 18 }}>Países</h3>{(ev?.countries ?? []).length === 0 ? <p className="muted">Sem dados.</p> : ev!.countries.map(([k, n]) => (<div key={k} className="bar"><span>{k}</span><i style={{ "--w": `${(n / ev!.countries[0][1]) * 100}%` } as CSSProperties} /><b>{n}</b></div>))}</div>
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
