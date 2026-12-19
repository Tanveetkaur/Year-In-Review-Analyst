"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  applyThemeToDom,
  resolveTheme,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type ThemeChoice,
} from "./themeScript";

interface ThemeContextValue {
  theme: ThemeChoice;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemeChoice) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  resolvedTheme: "dark",
  setTheme: () => undefined,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeChoice>("dark");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("dark");

  useEffect(() => {
    let initial: ThemeChoice = "dark";
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "system" || saved === "light" || saved === "dark") {
        initial = saved;
      }
    } catch {
      // Ignore storage access errors in restricted browsing modes.
    }
    setThemeState(initial);

    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = (choice: ThemeChoice, prefersDark: boolean) => {
      const nextResolved = resolveTheme(choice, prefersDark);
      setResolvedTheme(nextResolved);
      applyThemeToDom(nextResolved);
    };
    sync(initial, mql.matches);

    const onChange = (e: MediaQueryListEvent) => {
      setThemeState((current) => {
        sync(current, e.matches);
        return current;
      });
    };
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const setTheme = useCallback((next: ThemeChoice) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage failures.
    }
    const prefersDark = typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const nextResolved = resolveTheme(next, prefersDark);
    setResolvedTheme(nextResolved);
    applyThemeToDom(nextResolved);
  }, []);

  const value = useMemo(() => ({ theme, resolvedTheme, setTheme }), [theme, resolvedTheme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
