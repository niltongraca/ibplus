import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  SEASONAL_THEMES,
  CAUSE_THEMES,
  getActiveSeasonalTheme,
  isSeasonalTheme,
  isCauseTheme,
  getCauseThemeById,
  getSuggestedCauseTheme,
} from "./themes";

describe("themes", () => {
  it("devolve null quando não há tema comemorativo activo", () => {
    assert.equal(getActiveSeasonalTheme(new Date(2026, 11, 23))?.id ?? null, null);
    assert.equal(getActiveSeasonalTheme(new Date(2026, 11, 27))?.id ?? null, null);
    assert.equal(getActiveSeasonalTheme(new Date(2027, 0, 15))?.id ?? null, null);
  });

  it("devolve o tema Natal dentro do intervalo 24–26 de dezembro", () => {
    assert.equal(getActiveSeasonalTheme(new Date(2026, 11, 24))?.id, "christmas");
    assert.equal(getActiveSeasonalTheme(new Date(2026, 11, 25))?.id, "christmas");
    assert.equal(getActiveSeasonalTheme(new Date(2026, 11, 26))?.id, "christmas");
  });

  it("devolve temas angolanos nas respetivas datas", () => {
    assert.equal(getActiveSeasonalTheme(new Date(2026, 0, 1))?.id, "new-year");           // 1 Jan
    assert.equal(getActiveSeasonalTheme(new Date(2026, 1, 4))?.id, "armed-struggle");     // 4 Fev
    assert.equal(getActiveSeasonalTheme(new Date(2026, 1, 17))?.id, "carnival");          // 17 Fev (Carnaval)
    assert.equal(getActiveSeasonalTheme(new Date(2026, 2, 8))?.id, "womens-day");         // 8 Mar
    assert.equal(getActiveSeasonalTheme(new Date(2026, 3, 4))?.id, "peace-day");          // 4 Abr
    assert.equal(getActiveSeasonalTheme(new Date(2026, 4, 1))?.id, "workers-day");        // 1 Mai
    assert.equal(getActiveSeasonalTheme(new Date(2026, 8, 17))?.id, "heroes-day");        // 17 Set
    assert.equal(getActiveSeasonalTheme(new Date(2026, 10, 2))?.id, "all-souls");         // 2 Nov
    assert.equal(getActiveSeasonalTheme(new Date(2026, 10, 11))?.id, "independence");     // 11 Nov
  });

  it("Carnaval cobre 3 dias (16–18 fevereiro)", () => {
    assert.equal(getActiveSeasonalTheme(new Date(2026, 1, 16))?.id, "carnival");
    assert.equal(getActiveSeasonalTheme(new Date(2026, 1, 17))?.id, "carnival");
    assert.equal(getActiveSeasonalTheme(new Date(2026, 1, 18))?.id, "carnival");
  });

  it("devolve outro tema quando o intervalo activo muda", () => {
    assert.equal(getActiveSeasonalTheme(new Date(2026, 10, 31))?.id ?? null, null);
    assert.equal(SEASONAL_THEMES.length, 10);
  });

  it("aceita apenas identificadores de temas comemorativos conhecidos", () => {
    assert.equal(isSeasonalTheme("christmas"), true);
    assert.equal(isSeasonalTheme("new-year"), true);
    assert.equal(isSeasonalTheme("armed-struggle"), true);
    assert.equal(isSeasonalTheme("carnival"), true);
    assert.equal(isSeasonalTheme("womens-day"), true);
    assert.equal(isSeasonalTheme("peace-day"), true);
    assert.equal(isSeasonalTheme("workers-day"), true);
    assert.equal(isSeasonalTheme("heroes-day"), true);
    assert.equal(isSeasonalTheme("all-souls"), true);
    assert.equal(isSeasonalTheme("independence"), true);
    assert.equal(isSeasonalTheme("light"), false);
    assert.equal(isSeasonalTheme("dark"), false);
    assert.equal(isSeasonalTheme("system"), false);
    assert.equal(isSeasonalTheme(null), false);
    assert.equal(isSeasonalTheme(undefined), false);
  });

  it("temas de causa: validação e pesquisa", () => {
    assert.equal(isCauseTheme("november-blue"), true);
    assert.equal(isCauseTheme("october-pink"), true);
    assert.equal(isCauseTheme("september-yellow"), true);
    assert.equal(isCauseTheme("invalid"), false);
    assert.equal(isCauseTheme(null), false);
    assert.equal(isCauseTheme(undefined), false);

    const novemberBlue = getCauseThemeById("november-blue");
    assert.ok(novemberBlue);
    assert.equal(novemberBlue?.month, 11);
    assert.equal(novemberBlue?.name, "Novembro Azul");

    assert.equal(getCauseThemeById("invalid" as any), undefined);
  });

  it("tema de causa sugerido para o mês actual", () => {
    // Novembro -> Novembro Azul (primeiro da lista para mês 11)
    const suggested = getSuggestedCauseTheme(new Date(2026, 10, 15));
    assert.ok(suggested);
    assert.equal(suggested?.id, "november-blue");

    // Outubro -> Outubro Rosa
    const october = getSuggestedCauseTheme(new Date(2026, 9, 15));
    assert.ok(october);
    assert.equal(october?.id, "october-pink");

    // Mês sem tema (não deveria acontecer, todos os meses têm)
    const anyMonth = getSuggestedCauseTheme(new Date(2026, 5, 15)); // Junho
    assert.ok(anyMonth);
    assert.equal(anyMonth?.month, 6);
  });

  it("CAUSE_THEMES tem 25 entradas (alguns meses têm 2 ou 3 temas)", () => {
    assert.equal(CAUSE_THEMES.length, 25);
    // Meses com 3 temas: Março (3), Setembro (3). Outros têm 2.
    const expectedPerMonth: Record<number, number> = {
      1: 1,  // Janeiro Branco
      2: 2,  // Fevereiro Roxo, Laranja
      3: 3,  // Março Azul, Roxo, Amarelo
      4: 2,  // Abril Azul, Verde
      5: 2,  // Maio Amarelo, Vermelho
      6: 2,  // Junho Vermelho, Laranja
      7: 2,  // Julho Amarelo, Verde
      8: 2,  // Agosto Dourado, Laranja
      9: 3,  // Setembro Amarelo, Verde, Vermelho
      10: 2, // Outubro Rosa, Verde
      11: 2, // Novembro Azul, Roxo
      12: 2, // Dezembro Vermelho, Laranja
    };
    for (let m = 1; m <= 12; m++) {
      const count = CAUSE_THEMES.filter((t) => t.month === m).length;
      assert.equal(count, expectedPerMonth[m], `Mês ${m} deve ter ${expectedPerMonth[m]} temas`);
    }
  });
});
