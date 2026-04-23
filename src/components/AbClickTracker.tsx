"use client";

import { useEffect } from "react";

/**
 * Public-page-only click tracker. Attaches one delegated listener to the
 * document and posts a conversion event to /api/events whenever a CTA
 * button is clicked.
 *
 * Fires whenever there's an active experiment on the page — including
 * when the visitor is bucketed to Control (variantId null). The server
 * recognises null variantId as a control conversion.
 *
 * Uses sendBeacon so navigation to the button's href isn't delayed by
 * the POST.
 */
export function AbClickTracker({
  variantId,
  pageSlug,
}: {
  variantId: string | null;
  pageSlug: string;
}) {
  useEffect(() => {
    if (!pageSlug) return;

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const btn = target.closest<HTMLElement>(".prim-button a, .prim-button button");
      if (!btn) return;

      const payload = JSON.stringify({
        variantId: variantId || null,
        pageSlug,
        kind: "conversion",
        conversionType: "cta_click",
      });

      // sendBeacon is the right primitive here: the request keeps flying
      // even if the click causes navigation away from the page.
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/events", blob);
        return;
      }

      // Fallback for older browsers that lack sendBeacon. Keepalive fetch
      // has similar semantics — the browser is allowed to let the request
      // finish after the page unloads.
      fetch("/api/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: payload,
        keepalive: true,
        credentials: "same-origin",
      }).catch(() => {
        /* analytics never blocks UX */
      });
    };

    document.addEventListener("click", onClick, { capture: true });
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
    };
  }, [variantId, pageSlug]);

  return null;
}
