import type { Signals } from "./types";

/** Carregado em chunk separado (import dinâmico). Só mede comportamento, não decide nada. */
export function start() {
  const moves: Signals["moves"] = [];
  let clicks = 0, keys = 0, touch = false;
  const t0 = performance.now();
  const mv = (e: MouseEvent) => { if (moves.length < 600) moves.push([e.clientX, e.clientY, Math.round(performance.now() - t0)]); };
  const ck = () => clicks++, kd = () => keys++, ts = () => (touch = true);
  addEventListener("mousemove", mv, { passive: true });
  addEventListener("click", ck); addEventListener("keydown", kd); addEventListener("touchstart", ts, { passive: true });
  return {
    snapshot: (): Signals => ({
      moves, clicks, keys, touch, dwell: performance.now() - t0,
      webdriver: !!navigator.webdriver, plugins: navigator.plugins?.length ?? 0, langs: navigator.languages?.length ?? 0,
    }),
    stop: () => {
      removeEventListener("mousemove", mv); removeEventListener("click", ck);
      removeEventListener("keydown", kd); removeEventListener("touchstart", ts);
    },
  };
}
