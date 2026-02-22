import { useState, useEffect } from "react";

/**
 * Scoped theme hook: each interface (patient, clinician, hospital, operator) 
 * has its own toggle. Default is light (off).
 */
export function useTheme(scope?: string) {
  const storageKey = scope ? `theme-${scope}` : "theme";

  const [isDark, setIsDark] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(storageKey) === "dark";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
      localStorage.setItem(storageKey, "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem(storageKey, "light");
    }
  }, [isDark, storageKey]);

  // On mount, sync with the scoped preference
  useEffect(() => {
    const stored = localStorage.getItem(storageKey);
    const shouldBeDark = stored === "dark";
    setIsDark(shouldBeDark);
    const root = document.documentElement;
    if (shouldBeDark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [storageKey]);

  const toggle = () => setIsDark(prev => !prev);

  return { isDark, toggle };
}
