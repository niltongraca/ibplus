"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { getActiveSeasonalTheme, type SeasonalTheme } from "@/lib/themes";

export type Theme = "light" | "dark" | "system";

interface ThemeContextType {
  theme: Theme;
  resolvedTheme: "light" | "dark";
  seasonalTheme: SeasonalTheme | null;
  toggle: () => void;
  setTheme: (t: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "system",
  resolvedTheme: "light",
  seasonalTheme: null,
  toggle: () => {},
  setTheme: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}

const STORAGE_KEY = "ibplus_theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";
type ResolvedTheme = "light" | "dark";

function readStoredTheme(): Theme | null {
  const value = localStorage.getItem(STORAGE_KEY);
  return value === "light" || value === "dark" ? value : null;
}

function subscribeStoredTheme(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function getStoredTheme(): Theme | null {
  return readStoredTheme();
}

// No servidor ainda não existe localStorage: `undefined` distingue "não hidratado".
function getServerStoredTheme(): undefined {
  return undefined;
}

function subscribeSystemTheme(onChange: () => void) {
  const mq = window.matchMedia(DARK_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function getSystemTheme(): ResolvedTheme {
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

function getServerSystemTheme(): ResolvedTheme {
  return "light";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [override, setOverride] = useState<Theme | null>(null);
  const stored = useSyncExternalStore<Theme | null | undefined>(
    subscribeStoredTheme,
    getStoredTheme,
    getServerStoredTheme
  );
  const systemTheme = useSyncExternalStore<ResolvedTheme>(
    subscribeSystemTheme,
    getSystemTheme,
    getServerSystemTheme
  );

  const hydrated = stored !== undefined;

  // Tema comemorativo activo no momento (ex.: Natal entre 24 e 26 de dezembro).
  // Derivado de forma pura para não usar efeitos com setState no render.
  const seasonal = useMemo(() => getActiveSeasonalTheme(), []);

  const theme: Theme = override ?? (seasonal ? "light" : stored ?? "system");
  const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;

  useEffect(() => {
    const activeSeasonal = seasonal && !override ? seasonal : null;
    document.documentElement.setAttribute("data-season", activeSeasonal?.id ?? "");
    document.documentElement.classList.toggle("dark", resolvedTheme === "dark");
  }, [resolvedTheme, override, seasonal]);

  const setTheme = useCallback((t: Theme) => {
    setOverride(t);
    if (t === "system") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, t);
  }, []);

  const toggle = useCallback(() => {
    setTheme(resolvedTheme === "light" ? "dark" : "light");
  }, [resolvedTheme, setTheme]);

  const value = useMemo(
    () => ({ theme, resolvedTheme, seasonalTheme: seasonal, toggle, setTheme }),
    [theme, resolvedTheme, seasonal, toggle, setTheme]
  );

  // Evita flash de tema errado antes de hidratar (SSR).
  if (!hydrated) {
    return <>{children}</>;
  }

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
