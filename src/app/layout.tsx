import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Humanflare · Prove que você é humano", description: "Mais segurança. Uma internet melhor. Verificação de humanos por comportamento, sem atrito.", icons: { icon: "/icon.svg" } };
export const viewport: Viewport = { themeColor: "#09090b" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="pt-BR"><body>{children}</body></html>);
}
