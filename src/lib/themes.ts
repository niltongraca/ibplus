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

// Temas opcionais de causas mensais (consciencialização) — o utilizador
// escolhe se quer activar. Não são automáticos; ficam guardados em
// localStorage `ibplus_cause_theme` e têm precedência sobre o tema
// comemorativo automático, mas não sobre a preferência manual de cor.
export type CauseThemeId =
  | "january-white"      // Janeiro Branco – saúde mental
  | "february-purple"    // Fevereiro Roxo – lúpus, fibromialgia, Alzheimer
  | "february-orange"    // Fevereiro Laranja – leucemia
  | "march-blue"         // Março Azul – câncer colorretal
  | "march-purple"       // Março Roxo – epilepsia
  | "march-yellow"       // Março Amarelo – endometriose
  | "april-blue"         // Abril Azul – autismo
  | "april-green"        // Abril Verde – segurança no trabalho
  | "may-yellow"         // Maio Amarelo – trânsito
  | "may-red"            // Maio Vermelho – hepatite
  | "june-red"           // Junho Vermelho – doação de sangue
  | "june-orange"        // Junho Laranja – anemia falciforme
  | "july-yellow"        // Julho Amarelo – hepatites virais
  | "july-green"         // Julho Verde – prevenção de acidentes
  | "august-gold"        // Agosto Dourado – aleitamento materno
  | "august-orange"      // Agosto Laranja – esclerose múltipla
  | "september-yellow"   // Setembro Amarelo – prevenção do suicídio
  | "september-green"    // Setembro Verde – doação de órgãos
  | "september-red"      // Setembro Vermelho – doenças cardiovasculares
  | "october-pink"       // Outubro Rosa – câncer de mama
  | "october-green"      // Outubro Verde – síndrome de Down
  | "november-blue"      // Novembro Azul – câncer de próstata
  | "november-purple"    // Novembro Roxo – prematuridade
  | "december-red"       // Dezembro Vermelho – HIV/AIDS
  | "december-orange";   // Dezembro Laranja – câncer de pele

export interface CauseTheme {
  id: CauseThemeId;
  name: string;
  month: number; // 1–12, para sugestão automática no mês certo
  description: string;
}

export const CAUSE_THEMES: readonly CauseTheme[] = [
  { id: "january-white", name: "Janeiro Branco", month: 1, description: "Saúde mental e bem-estar emocional" },
  { id: "february-purple", name: "Fevereiro Roxo", month: 2, description: "Lúpus, fibromialgia e Alzheimer" },
  { id: "february-orange", name: "Fevereiro Laranja", month: 2, description: "Leucemia e doenças hematológicas" },
  { id: "march-blue", name: "Março Azul", month: 3, description: "Câncer colorretal" },
  { id: "march-purple", name: "Março Roxo", month: 3, description: "Epilepsia" },
  { id: "march-yellow", name: "Março Amarelo", month: 3, description: "Endometriose" },
  { id: "april-blue", name: "Abril Azul", month: 4, description: "Autismo e conscientização" },
  { id: "april-green", name: "Abril Verde", month: 4, description: "Segurança e saúde no trabalho" },
  { id: "may-yellow", name: "Maio Amarelo", month: 5, description: "Segurança no trânsito" },
  { id: "may-red", name: "Maio Vermelho", month: 5, description: "Hepatites virais" },
  { id: "june-red", name: "Junho Vermelho", month: 6, description: "Doação de sangue" },
  { id: "june-orange", name: "Junho Laranja", month: 6, description: "Anemia falciforme" },
  { id: "july-yellow", name: "Julho Amarelo", month: 7, description: "Hepatites virais" },
  { id: "july-green", name: "Julho Verde", month: 7, description: "Prevenção de acidentes de trabalho" },
  { id: "august-gold", name: "Agosto Dourado", month: 8, description: "Aleitamento materno" },
  { id: "august-orange", name: "Agosto Laranja", month: 8, description: "Esclerose múltipla" },
  { id: "september-yellow", name: "Setembro Amarelo", month: 9, description: "Prevenção do suicídio" },
  { id: "september-green", name: "Setembro Verde", month: 9, description: "Doação de órgãos e tecidos" },
  { id: "september-red", name: "Setembro Vermelho", month: 9, description: "Doenças cardiovasculares" },
  { id: "october-pink", name: "Outubro Rosa", month: 10, description: "Câncer de mama" },
  { id: "october-green", name: "Outubro Verde", month: 10, description: "Síndrome de Down" },
  { id: "november-blue", name: "Novembro Azul", month: 11, description: "Câncer de próstata" },
  { id: "november-purple", name: "Novembro Roxo", month: 11, description: "Prematuridade" },
  { id: "december-red", name: "Dezembro Vermelho", month: 12, description: "HIV/AIDS" },
  { id: "december-orange", name: "Dezembro Laranja", month: 12, description: "Câncer de pele" },
];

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

export function isCauseTheme(value: unknown): value is CauseThemeId {
  return typeof value === "string" && CAUSE_THEMES.some((theme) => theme.id === value);
}

export function getCauseThemeById(id: CauseThemeId): CauseTheme | undefined {
  return CAUSE_THEMES.find((theme) => theme.id === id);
}

export function getSuggestedCauseTheme(now: Date = new Date()): CauseTheme | null {
  const month = now.getMonth() + 1;
  const themesForMonth = CAUSE_THEMES.filter((t) => t.month === month);
  return themesForMonth[0] ?? null;
}
