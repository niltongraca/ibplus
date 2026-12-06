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

  it("devolve outro tema quando o intervalo activo muda", () => {
    assert.equal(getActiveSeasonalTheme(new Date(2026, 10, 31))?.id ?? null, null);
    assert.equal(SEASONAL_THEMES.length, 1);
  });

  it("aceita apenas identificadores de temas comemorativos conhecidos", () => {
    assert.equal(isSeasonalTheme("christmas"), true);
    assert.equal(isSeasonalTheme("light"), false);
    assert.equal(isSeasonalTheme("dark"), false);
    assert.equal(isSeasonalTheme("system"), false);
    assert.equal(isSeasonalTheme(null), false);
    assert.equal(isSeasonalTheme(undefined), false);
  });
});
