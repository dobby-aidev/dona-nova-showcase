"use client";

import { useCallback, useSyncExternalStore } from "react";

export type DonaLang = "tr" | "en";

function subscribe(callback: () => void) {
  window.addEventListener("dona:lang-change", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("dona:lang-change", callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot(): DonaLang {
  try {
    const stored = localStorage.getItem("dona_lang");
    if (stored === "en") return "en";
  } catch {}
  return "tr";
}

function getServerSnapshot(): DonaLang {
  return "tr";
}

export function useDonaLang(): [DonaLang, (next: DonaLang) => void] {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setLang = useCallback((next: DonaLang) => {
    try {
      localStorage.setItem("dona_lang", next);
    } catch {}
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("dona:lang-change", { detail: next }));
    }
  }, []);

  return [lang, setLang];
}
