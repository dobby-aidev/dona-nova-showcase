/**
 * useIsMobile — SSR-safe reactive breakpoint hook
 * Matches max-width: 768px (Dona Nova canonical mobile breakpoint)
 */
"use client";

import { useSyncExternalStore } from "react";

const MOBILE_BREAKPOINT = 768;

function subscribe(callback: () => void) {
  const mq = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

export function useIsMobile(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT}px)`).matches,
    () => false
  );
}
