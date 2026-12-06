// Temas comemorativos activados automaticamente quando chega a data
// comemorativa (ex.: Natal, 24–26 de dezembro). O utilizador pode ainda
// forçar manualmente um tema via localStorage (`ibplus_theme`), o que tem
// precedência sobre o tema automático.

export type SeasonalThemeId = "christmas";

export interface SeasonalTheme {
  id: SeasonalThemeId;
  name: string;
  /** Mês (1–12) e dia de início, inclusivo. */
  startMonth: number;
  startDay: number;
  /** Mês (1–12) e dia de fim, inclusivo. */
  endMonth: number;
  endDay: number;
}

export const SEASONAL_THEMES: readonly SeasonalTheme[] = [
  {
    id: "christmas",
    name: "Natal",
    startMonth: 12,
    startDay: 24,
    endMonth: 12,
    endDay: 26,
  },
];

function inRange(theme: SeasonalTheme, month: number, day: number): boolean {
  const start = theme.startMonth * 100 + theme.startDay;
  const end = theme.endMonth * 100 + theme.endDay;
  const current = month * 100 + day;
  if (start <= end) {
    return current >= start && current <= end;
  }
  // Temas que cruzam o fim de ano (ex.: início em novembro, fim em janeiro).
  const inStartYear = current >= start && current <= 1231;
  const inEndYear = current <= end;
  return inStartYear || inEndYear;
}

/** Devolve o tema comemorativo ativo na data indicada (local) ou `null`. */
export function getActiveSeasonalTheme(now: Date = new Date()): SeasonalTheme | null {
  const month = now.getMonth() + 1;
  const day = now.getDate();
  for (const theme of SEASONAL_THEMES) {
    if (inRange(theme, month, day)) return theme;
  }
  return null;
}

export function isSeasonalTheme(value: unknown): value is SeasonalThemeId {
  return typeof value === "string" && SEASONAL_THEMES.some((theme) => theme.id === value);
}
