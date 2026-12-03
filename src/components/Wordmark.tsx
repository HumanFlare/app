import Link from "next/link";
import Logo from "./Logo";
export default function Wordmark({ size = 34 }: { size?: number }) {
  return (<Link href="/" className="wm" aria-label="Humanflare, página inicial"><Logo size={size} /><span><b>Human</b><em>flare</em></span></Link>);
}
