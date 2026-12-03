export type Signals = {
  moves: [number, number, number][]; // x, y, t(ms)
  clicks: number; keys: number; dwell: number;
  touch: boolean; webdriver: boolean; plugins: number; langs: number;
};
export type PassToken = { kind: "pass"; site: string; jti: string };
