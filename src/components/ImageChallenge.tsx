"use client";
import { useState } from "react";
import { asset } from "@/lib/assets";

export type Challenge = { prompt: string; tiles: string[]; ticket: string };

export default function ImageChallenge({ c, onDone, endpoint = "/api/image", onResult }: { c: Challenge; onDone?: (token: string | null, why?: string) => void; endpoint?: string; onResult?: (r: { ok?: boolean; redirect?: string }) => void }) {
  const [sel, setSel] = useState<number[]>([]);
  const toggle = (i: number) => setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));
  async function send() {
    const r = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ticket: c.ticket, picks: sel }) }).then((x) => x.json());
    if (onResult) return onResult(r);
    onDone?.(r.ok ? r.token : null);
  }
  return (
    <div className="hf-img" role="group" aria-label={c.prompt}>
      <p>{c.prompt}</p>
      <div className="hf-grid">
        {c.tiles.map((t, i) => (
          <button key={i} style={{ animationDelay: `${i * 45}ms` }} type="button" aria-pressed={sel.includes(i)} className={sel.includes(i) ? "on" : ""} onClick={() => toggle(i)} aria-label={t}><img src={asset(`tiles/${t}.svg`)} alt="" width={44} height={44} draggable={false} /></button>
        ))}
      </div>
      <button type="button" className="hf-verify" onClick={send}>Verificar</button>
    </div>
  );
}
