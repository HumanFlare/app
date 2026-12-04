"use client";
import { useEffect, useState } from "react";
const W = ["formulários", "logins", "cadastros", "checkouts", "comentários"];
export default function RotatingWords() {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((n) => (n + 1) % W.length), 2200); return () => clearInterval(t); }, []);
  return <span className="rw" aria-live="off"><em key={i}>{W[i]}</em></span>;
}
