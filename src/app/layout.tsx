import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Humanflare — Prove que você é humano", description: "Mais segurança. Uma internet melhor." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="pt-BR"><body>{children}</body></html>);
}
