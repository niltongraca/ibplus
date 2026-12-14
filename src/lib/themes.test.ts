import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { SEASONAL_THEMES, getActiveSeasonalTheme, isSeasonalTheme } from "./themes";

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
});
