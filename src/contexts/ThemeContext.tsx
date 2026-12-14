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
import {
  getActiveSeasonalTheme,
  type SeasonalTheme,
  type CauseThemeId,
  CAUSE_THEMES,
  isCauseTheme,
} from "@/lib/themes";

// Tema padrão é apenas "dark" — o utilizador pode alternar para "light"
// se quiser, mas "system" e "light" deixam de ser opções automáticas.
export type Theme = "dark" | "light";

interface ThemeContextType {
  theme: Theme;
  resolvedTheme: "dark" | "light";
  seasonalTheme: SeasonalTheme | null;
  causeTheme: CauseThemeId | null;
  toggle: () => void;
  setTheme: (t: Theme) => void;
  setCauseTheme: (id: CauseThemeId | null) => void;
  availableCauseThemes: readonly { id: CauseThemeId; name: string; month: number; description: string }[];
}

const ThemeContext = createContext<ThemeContextType>({
  theme: "dark",
  resolvedTheme: "dark",
  seasonalTheme: null,
  causeTheme: null,
  toggle: () => {},
  setTheme: () => {},
  setCauseTheme: () => {},
  availableCauseThemes: CAUSE_THEMES,
});

export function useTheme() {
  return useContext(ThemeContext);
}

const STORAGE_KEY = "ibplus_theme";
const CAUSE_STORAGE_KEY = "ibplus_cause_theme";
type ResolvedTheme = "dark" | "light";

function readStoredTheme(): Theme | null {
  const value = localStorage.getItem(STORAGE_KEY);
  return value === "dark" || value === "light" ? value : null;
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

function readStoredCauseTheme(): CauseThemeId | null {
  const value = localStorage.getItem(CAUSE_STORAGE_KEY);
  return value && isCauseTheme(value) ? value : null;
}

function subscribeStoredCauseTheme(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function getStoredCauseTheme(): CauseThemeId | null {
  return readStoredCauseTheme();
}

function getServerStoredCauseTheme(): null {
  return null;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [override, setOverride] = useState<Theme | null>(null);
  const stored = useSyncExternalStore<Theme | null | undefined>(
    subscribeStoredTheme,
    getStoredTheme,
    getServerStoredTheme
  );
  const [causeOverride, setCauseOverride] = useState<CauseThemeId | null>(null);
  const storedCause = useSyncExternalStore<CauseThemeId | null>(
    subscribeStoredCauseTheme,
    getStoredCauseTheme,
    getServerStoredCauseTheme
  );

  const hydrated = stored !== undefined;

  // Tema comemorativo activo no momento (ex.: Natal entre 24 e 26 de dezembro).
  // Derivado de forma pura para não usar efeitos com setState no render.
  const seasonal = useMemo(() => getActiveSeasonalTheme(), []);

  // Tema de causa opcional escolhido pelo utilizador (prevalece sobre o sazonal).
  const causeTheme = causeOverride ?? storedCause;

  // Dark é o padrão; se o utilizador não escolheu nada, usa dark.
  const theme: Theme = override ?? stored ?? "dark";
  const resolvedTheme: ResolvedTheme = theme;

  useEffect(() => {
    // Prioridade: causeTheme (escolha do utilizador) > seasonal (automático) > nenhum
    const activeSeasonal = causeTheme ? null : seasonal;
    document.documentElement.setAttribute("data-season", activeSeasonal?.id ?? "");
    document.documentElement.setAttribute("data-cause", causeTheme ?? "");
    document.documentElement.classList.toggle("dark", resolvedTheme === "dark");
  }, [resolvedTheme, causeTheme, seasonal]);

  const setTheme = useCallback((t: Theme) => {
    setOverride(t);
    localStorage.setItem(STORAGE_KEY, t);
  }, []);

  const setCauseTheme = useCallback((id: CauseThemeId | null) => {
    setCauseOverride(id);
    if (id) localStorage.setItem(CAUSE_STORAGE_KEY, id);
    else localStorage.removeItem(CAUSE_STORAGE_KEY);
  }, []);

  const toggle = useCallback(() => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  }, [resolvedTheme, setTheme]);

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      seasonalTheme: seasonal,
      causeTheme,
      toggle,
      setTheme,
      setCauseTheme,
      availableCauseThemes: CAUSE_THEMES,
    }),
    [theme, resolvedTheme, seasonal, causeTheme, toggle, setTheme, setCauseTheme]
  );

  // Evita flash de tema errado antes de hidratar (SSR).
  if (!hydrated) {
    return <>{children}</>;
  }

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
