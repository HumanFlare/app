"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Humanflare from "@/components/Humanflare";
import { DEFAULT_PRESET, type Preset } from "@/lib/hf/preset";

function Inner() {
  const key = useSearchParams().get("sitekey") ?? "";
  const [p, setP] = useState<Preset>(DEFAULT_PRESET);
  useEffect(() => { fetch(`/api/config?sitekey=${encodeURIComponent(key)}`).then((r) => r.json()).then(setP).catch(() => {}); }, [key]);
  const parent = typeof document !== "undefined" && document.referrer ? new URL(document.referrer).origin : "";
  useEffect(() => {
    if (!parent) return;
    const send = () => window.parent.postMessage({ humanflareHeight: document.documentElement.scrollHeight }, parent);
    const ro = new ResizeObserver(send); ro.observe(document.body); send();
    return () => ro.disconnect();
  }, [parent]);
  return <Humanflare siteKey={key} preset={p} onToken={(t) => parent && window.parent.postMessage({ humanflare: t }, parent)} />;
}
export default function Widget() { return <Suspense><div style={{ padding: 4 }}><Inner /></div></Suspense>; }
