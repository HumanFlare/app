"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Humanflare from "@/components/Humanflare";

function Inner() {
  const q = useSearchParams();
  const parent = typeof document !== "undefined" && document.referrer ? new URL(document.referrer).origin : "";
  return <Humanflare siteKey={q.get("sitekey") ?? ""} label={q.get("label") ?? "Sou humano"}
    onToken={(t) => parent && window.parent.postMessage({ humanflare: t }, parent)} />;
}
export default function Widget() { return <Suspense><Inner /></Suspense>; }
