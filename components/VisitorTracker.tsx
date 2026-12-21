"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const SESSION_TRACK_KEY = "nra_visitor_tracked";

export function VisitorTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/studio")) return;

    try {
      if (window.sessionStorage.getItem(SESSION_TRACK_KEY) === "1") {
        return;
      }
      window.sessionStorage.setItem(SESSION_TRACK_KEY, "1");
    } catch {
      // sessionStorage may be unavailable in restricted contexts
    }

    void fetch("/api/track", {
      method: "POST",
      keepalive: true,
    }).catch(() => {
      // Silently ignore tracking failures so UX is never impacted
    });
  }, [pathname]);

  return null;
}
