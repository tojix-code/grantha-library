"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Thin gold progress bar at the very top while a page is loading.
 * Server pages take a moment (database queries, occasional cold
 * starts), and without instant feedback a click feels like the site
 * is stuck. The bar starts the moment an internal link is clicked
 * and finishes when the new page arrives.
 */
export default function NavProgress() {
  const pathname = usePathname();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const timer = useRef<number | null>(null);

  // Navigation finished: complete the bar, then hide it.
  useEffect(() => {
    if (state !== "loading") return;
    setState("done");
    timer.current = window.setTimeout(() => setState("idle"), 350);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement).closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const url = new URL(href, window.location.href);
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        return;
      }
      setState("loading");
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  if (state === "idle") return null;

  return (
    <div className="nav-progress" aria-hidden="true">
      <div className={`nav-progress-bar${state === "done" ? " done" : ""}`} />
    </div>
  );
}
