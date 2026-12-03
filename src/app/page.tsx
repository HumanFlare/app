import Link from "next/link";
import Logo from "@/components/Logo";
import Wordmark from "@/components/Wordmark";
import Humanflare from "@/components/Humanflare";
import Snippets from "@/components/Snippets";

const steps = [
  ["Observa", "Mede como a pessoa se move e interage com a página, sem pedir nada além de um clique."],
  ["Decide", "O servidor calcula o risco. Quem parece humano passa na hora; ninguém decide pelo navegador."],
  ["Desafia", "Só quando algo foge do padrão aparece uma verificação por imagens."],
];
const pillars = [
  ["Decisão no servidor", "Sinais do navegador são só evidência. O veredito e os tokens nascem no backend."],
  ["Tokens de uso único", "AES-256-GCM, validade de 2 minutos e consumo imediato contra repetição."],
  ["Senhas com scrypt", "Hash que exige memória, sal por conta e pimenta derivada do seu .env."],
  ["Dados em chunks cifrados", "Gráficos e predefinições do painel são salvos criptografados em pedaços no GitHub."],
];

export default function Home() {
  return (
    <>
      <header className="nav rise">
        <Wordmark />
        <nav><Link href="#integrar">Integração</Link><Link href="#seguranca">Segurança</Link><Link href="/auth" className="btn ghost">Entrar</Link><Link href="/auth?m=signup" className="btn">Criar conta</Link></nav>
      </header>
      <main>
        <section className="hero">
          <div className="glow" aria-hidden />
          <div className="hero-text">
            <h1 className="rise" style={{ "--d": "80ms" } as React.CSSProperties}>Prove que você é humano.</h1>
            <p className="lead rise" style={{ "--d": "160ms" } as React.CSSProperties}>O Humanflare protege formulários, logins e cadastros da sua empresa lendo o comportamento de quem chega, e só incomoda quem parece um robô.</p>
            <div className="cta rise" style={{ "--d": "240ms" } as React.CSSProperties}><Link href="/auth?m=signup" className="btn big">Criar conta</Link><Link href="#integrar" className="btn ghost big">Ver como integrar</Link></div>
          </div>
          <div className="hero-art rise" style={{ "--d": "200ms" } as React.CSSProperties}>
            <div className="float"><Logo size={190} spin /></div>
            <div className="demo"><Humanflare siteKey="pk_internal" /><small>Experimente: é o widget real.</small></div>
          </div>
        </section>

        <section className="section">
          <h2>Como funciona</h2>
          <ol className="steps">{steps.map(([t, d], i) => (<li key={t} className="card rise" style={{ "--d": `${i * 90}ms` } as React.CSSProperties}><span className="num">{i + 1}</span><h3>{t}</h3><p>{d}</p></li>))}</ol>
        </section>

        <section className="section" id="seguranca">
          <h2>Feito para uso empresarial</h2>
          <div className="grid4">{pillars.map(([t, d]) => (<div key={t} className="card hover"><h3>{t}</h3><p>{d}</p></div>))}</div>
        </section>

        <section className="section" id="integrar">
          <h2>Integre do seu jeito</h2>
          <p className="muted">HTML no front, e HTML, JavaScript, TypeScript ou C++ no back. A aparência vem do seu painel.</p>
          <Snippets siteKey="pk_sua_chave" base="https://seu-dominio.com" />
        </section>
      </main>
      <footer className="foot"><Wordmark size={26} /><span>Mais segurança. Uma internet melhor.</span></footer>
    </>
  );
}
