"use client";
import { useState } from "react";
import Humanflare from "@/components/Humanflare";

export default function Home() {
  const [token, setToken] = useState<string | null>(null);
  return (
    <main className="home">
      <h1><b>Human</b><em>flare</em></h1>
      <p>Prove que você é humano.</p>
      <Humanflare siteKey="pk_demo" onToken={setToken} />
      <button className="hf-verify" disabled={!token} onClick={() => (location.href = `/api/auth/google?hf=${encodeURIComponent(token!)}`)}>
        Entrar com Google
      </button>
      <pre className="embed">{`<div id="humanflare" data-sitekey="pk_demo"></div>\n<script src="https://SEU-DOMINIO/humanflare.js" defer></script>`}</pre>
    </main>
  );
}
