"use client";

import { useEffect, useRef } from "react";
import type { Painting } from "@/lib/types";

export function PhotographViewTracker({ painting }: { painting: Painting }) {
  const lastTrackedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!painting.id || lastTrackedIdRef.current === painting.id) return;
    lastTrackedIdRef.current = painting.id;

    const sessionViewedKey = `nra_viewed_${painting.id}`;
    try {
      if (window.sessionStorage.getItem(sessionViewedKey) === "1") {
        return;
      }
      window.sessionStorage.setItem(sessionViewedKey, "1");
    } catch {
      // sessionStorage may be unavailable; server-side sessionId deduplication still applies
    }

    void fetch("/api/track/artwork", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        paintingId: painting.id,
        slug: painting.slug,
        title: painting.title,
        medium: painting.medium,
        series: painting.series,
      }),
    }).catch(() => {
      // Silently ignore tracking failures
    });
  }, [painting.id, painting.slug, painting.title, painting.medium, painting.series]);

  return null;
}
