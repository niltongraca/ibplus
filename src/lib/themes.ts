// Temas comemorativos activados automaticamente quando chega a data
// comemorativa (ex.: Natal, 24–26 de dezembro). O utilizador pode ainda
// forçar manualmente um tema via localStorage (`ibplus_theme`), o que tem
// precedência sobre o tema automático.
//
// Cada tema representa uma data comemorativa angolana. O intervalo
// costuma ser o próprio dia (início = fim) ou 2–3 dias para festas
// mais longas (ex.: Carnaval, Natal).

export type SeasonalThemeId =
  | "christmas"
  | "new-year"
  | "armed-struggle"
  | "carnival"
  | "womens-day"
  | "peace-day"
  | "workers-day"
  | "heroes-day"
  | "all-souls"
  | "independence";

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
  // Janeiro
  {
    id: "new-year",
    name: "Ano Novo",
    startMonth: 1,
    startDay: 1,
    endMonth: 1,
    endDay: 1,
  },
  // Fevereiro
  {
    id: "armed-struggle",
    name: "Início da Luta Armada",
    startMonth: 2,
    startDay: 4,
    endMonth: 2,
    endDay: 4,
  },
  {
    id: "carnival",
    name: "Carnaval",
    startMonth: 2,
    startDay: 16,
    endMonth: 2,
    endDay: 18,
  },
  // Março
  {
    id: "womens-day",
    name: "Dia Internacional da Mulher",
    startMonth: 3,
    startDay: 8,
    endMonth: 3,
    endDay: 8,
  },
  // Abril
  {
    id: "peace-day",
    name: "Dia da Paz",
    startMonth: 4,
    startDay: 4,
    endMonth: 4,
    endDay: 4,
  },
  // Maio
  {
    id: "workers-day",
    name: "Dia do Trabalhador",
    startMonth: 5,
    startDay: 1,
    endMonth: 5,
    endDay: 1,
  },
  // Setembro
  {
    id: "heroes-day",
    name: "Dia do Herói Nacional",
    startMonth: 9,
    startDay: 17,
    endMonth: 9,
    endDay: 17,
  },
  // Novembro
  {
    id: "all-souls",
    name: "Dia dos Finados",
    startMonth: 11,
    startDay: 2,
    endMonth: 11,
    endDay: 2,
  },
  {
    id: "independence",
    name: "Dia da Independência",
    startMonth: 11,
    startDay: 11,
    endMonth: 11,
    endDay: 11,
  },
  // Dezembro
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
