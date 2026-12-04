import Link from "next/link";
import type { CSSProperties } from "react";
import Logo from "@/components/Logo";
import Wordmark from "@/components/Wordmark";
import Humanflare from "@/components/Humanflare";
import Snippets from "@/components/Snippets";
import Reveal from "@/components/Reveal";
import Tilt from "@/components/Tilt";
import FX from "@/components/FX";
import ParticleField from "@/components/ParticleField";
import RotatingWords from "@/components/RotatingWords";
import Stats from "@/components/Stats";
import BehaviorLab from "@/components/BehaviorLab";

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
const steps = [
  ["Observa", "Mede como a pessoa se move e interage com a página, sem pedir nada além de um clique."],
  ["Decide", "O servidor calcula o risco. Quem parece humano passa na hora; o navegador nunca decide."],
  ["Desafia", "Só quando algo foge do padrão aparece uma verificação por imagens."],
];
const pillars = [
  ["Decisão no servidor", "Sinais do navegador são só evidência. O veredito e os tokens nascem no backend."],
  ["Tokens de uso único", "AES-256-GCM, validade de 2 minutos e consumo imediato contra repetição."],
  ["Senhas com scrypt", "Hash que exige memória, sal por conta e pimenta derivada do seu .env."],
  ["Dados em chunks cifrados", "Gráficos e predefinições do painel são salvos criptografados em pedaços no GitHub."],
  ["Sensibilidade por site", "Relaxado, equilibrado ou estrito: você escolhe quanto desafiar em cada site."],
  ["Domínios autorizados", "Cada chave só responde aos domínios que você cadastrar."],
  ["Aparência sua", "Cor, tema, arredondamento e texto do widget, com pré-visualização ao vivo."],
  ["Código pronto", "HTML, JavaScript, TypeScript e C++ já com a chave do seu site."],
];
const cases = [["Login e cadastro", "Barra contas falsas sem pôr um quebra-cabeça na frente de quem é real."], ["Checkout", "Protege o pagamento contra testes automáticos de cartão."], ["Formulários de contato", "Menos spam na caixa de entrada da equipe."], ["Comentários e avaliações", "Mantém a conversa entre pessoas."]];
const rows: [string, boolean, boolean][] = [["Sem atrito para quem parece humano", true, false], ["Lê o comportamento antes de decidir", true, false], ["Desafio só quando algo é suspeito", true, false], ["Decisão tomada no servidor", true, true], ["Token de uso único e curto", true, false], ["Sensibilidade ajustável por site", true, false], ["Aparência personalizável", true, false]];
const faq = [
  ["O Humanflare envia meus dados para terceiros?", "Não. A análise acontece no seu próprio servidor Humanflare. Contas ficam no seu banco e o backup do painel, cifrado, no seu repositório privado."],
  ["E se um robô imitar um humano?", "Nenhum sinal sozinho é infalível. Por isso o servidor combina vários sinais, aplica o desafio de imagens nos casos duvidosos e os tokens expiram e só valem uma vez."],
  ["Posso usar em qualquer linguagem?", "Sim. No front basta um trecho de HTML. No back, qualquer linguagem que faça uma chamada HTTP; o painel já traz JavaScript, TypeScript e C++."],
  ["Como escolho o quanto desafiar?", "Em cada site, defina Relaxado, Equilibrado ou Estrito. No laboratório acima você vê como cada nível reage ao seu movimento."],
  ["A quem pertencem as chaves?", "A você. A chave secreta aparece uma única vez no cadastro e só o hash dela é guardado."],
];

export default function Home() {
  return (
    <>
      <FX />
      <header className="nav rise">
        <Wordmark />
        <nav><Link href="#lab">Laboratório</Link><Link href="#seguranca">Segurança</Link><Link href="#integrar">Integração</Link><Link href="/auth" className="btn ghost">Entrar</Link><Link href="/auth?m=signup" className="btn">Criar conta</Link></nav>
      </header>
      <main>
        <section className="hero">
          <ParticleField />
          <div className="glow" aria-hidden />
          <div className="hero-text">
            <h1 className="rise" style={d(80)}>Prove que você é humano.</h1>
            <p className="lead rise" style={d(160)}>Proteja seus <RotatingWords /> lendo o comportamento de quem chega. O Humanflare só incomoda quem parece um robô.</p>
            <div className="cta rise" style={d(240)}><Link href="/auth?m=signup" className="btn big">Criar conta</Link><Link href="#lab" className="btn ghost big">Veja como ele enxerga você</Link></div>
          </div>
          <div className="hero-art rise" style={d(200)}>
            <div className="float"><Logo size={190} spin /></div>
            <div className="demo"><Humanflare siteKey="pk_internal" /><small>Experimente: é o widget real.</small></div>
          </div>
        </section>

        <div className="marquee" aria-hidden><div>{[0, 1].map((k) => (<span key={k}>Formulários · Logins · Cadastros · Checkouts · Comentários · Recuperação de senha · Newsletters · APIs públicas ·&nbsp;</span>))}</div></div>

        <section className="section"><Reveal><Stats /></Reveal></section>

        <section className="section">
          <Reveal><h2>Como funciona</h2></Reveal>
          <ol className="steps">{steps.map(([t, x], i) => (<li key={t}><Reveal delay={i * 120}><Tilt className="card"><span className="num">{i + 1}</span><h3>{t}</h3><p>{x}</p></Tilt></Reveal></li>))}</ol>
        </section>

        <section className="section" id="lab">
          <Reveal><h2>Veja como o Humanflare enxerga você</h2><p className="muted lab-intro">Mova o mouse sobre a área. A pontuação é calculada aqui no seu navegador, com a mesma regra usada no servidor, e nada é enviado. Troque a sensibilidade ou simule um robô simples para ver o veredito mudar.</p></Reveal>
          <Reveal delay={120}><BehaviorLab /></Reveal>
        </section>

        <section className="section" id="seguranca">
          <Reveal><h2>Feito para uso empresarial</h2></Reveal>
          <div className="grid4">{pillars.map(([t, x], i) => (<Reveal key={t} delay={(i % 4) * 90}><Tilt className="card"><h3>{t}</h3><p>{x}</p></Tilt></Reveal>))}</div>
        </section>

        <section className="section">
          <Reveal><h2>Onde ele protege</h2></Reveal>
          <div className="grid4">{cases.map(([t, x], i) => (<Reveal key={t} delay={i * 90}><Tilt className="card"><h3>{t}</h3><p>{x}</p></Tilt></Reveal>))}</div>
        </section>

        <section className="section">
          <Reveal><h2>Humanflare e o desafio sempre visível</h2></Reveal>
          <Reveal delay={100}><div className="tbl-wrap"><table className="compare"><thead><tr><th /><th>Humanflare</th><th>Desafio sempre visível</th></tr></thead><tbody>{rows.map(([l, a, b]) => (<tr key={l}><td>{l}</td><td className={a ? "yes" : "no"}>{a ? "✓" : "—"}</td><td className={b ? "yes" : "no"}>{b ? "✓" : "—"}</td></tr>))}</tbody></table></div></Reveal>
        </section>

        <section className="section" id="integrar">
          <Reveal><h2>Integre do seu jeito</h2><p className="muted">HTML no front, e HTML, JavaScript, TypeScript ou C++ no back. A aparência vem do seu painel.</p></Reveal>
          <Reveal delay={100}><Snippets siteKey="pk_sua_chave" base="https://seu-dominio.com" /></Reveal>
        </section>

        <section className="section faq">
          <Reveal><h2>Perguntas frequentes</h2></Reveal>
          {faq.map(([q, a], i) => (<Reveal key={q} delay={i * 60}><details><summary>{q}</summary><p>{a}</p></details></Reveal>))}
        </section>

        <section className="section final"><Reveal><h2>Mais segurança. Uma internet melhor.</h2><Link href="/auth?m=signup" className="btn big">Criar conta</Link></Reveal></section>
      </main>
      <footer className="foot"><Wordmark size={26} /><span>© Humanflare</span></footer>
    </>
  );
}
