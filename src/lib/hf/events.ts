import { opaque } from "./crypto";
import { kv } from "./store";
import type { Ev } from "./shield";

/** Registro dos eventos de segurança (últimos 100 por site). O IP vira hash curto; nada de IP em texto puro. */
export async function logEvent(site: string, e: Omit<Ev, "t" | "ip" | "ua"> & { ip: string; ua: string }): Promise<void> {
  try {
    const arr = (await kv.get<Ev[]>(`ev:${site}`)) ?? [];
    arr.unshift({ ...e, t: Date.now(), ip: opaque(`ip:${e.ip}`).slice(0, 10), ua: e.ua.slice(0, 60) });
    await kv.set(`ev:${site}`, arr.slice(0, 100));
  } catch { /* o log nunca derruba a verificação */ }
}
export const readEvents = async (site: string): Promise<Ev[]> => (await kv.get<Ev[]>(`ev:${site}`)) ?? [];
