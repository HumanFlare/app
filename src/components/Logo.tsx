import { asset } from "@/lib/assets";

/** Escudo com pessoa e órbita. O SVG (animado quando spin) vem do CDN. */
export default function Logo({ size = 40, spin = false }: { size?: number; spin?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={asset(spin ? "logo-spin.svg" : "logo.svg")} width={size} height={size} alt="Humanflare" draggable={false} />;
}
