import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { announcementCreateSchema, supportTicketCreateSchema } from "./admin";

describe("announcementCreateSchema", () => {
  it("aceita os tipos suportados", () => {
    for (const type of ["feature", "fix", "improvement", "notice", "system"]) {
      const result = announcementCreateSchema.safeParse({ title: "Aviso", type });
      assert.equal(result.success, true, type);
    }
  });

  it("rejeita um tipo desconhecido", () => {
    const result = announcementCreateSchema.safeParse({ title: "Aviso", type: "outro" });
    assert.equal(result.success, false);
  });
});

describe("supportTicketCreateSchema", () => {
  const valid = {
    category: "BUG",
    subject: "Erro ao guardar",
    message: "Ao clicar em guardar nada acontece.",
  };

  it("aceita um relato válido", () => {
    assert.equal(supportTicketCreateSchema.safeParse(valid).success, true);
  });

  it("rejeita categoria inválida", () => {
    const result = supportTicketCreateSchema.safeParse({ ...valid, category: "FOO" });
    assert.equal(result.success, false);
  });

  it("exige uma descrição com pelo menos 10 caracteres", () => {
    const result = supportTicketCreateSchema.safeParse({ ...valid, message: "curta" });
    assert.equal(result.success, false);
  });

  it("valida o email quando fornecido", () => {
    assert.equal(
      supportTicketCreateSchema.safeParse({ ...valid, email: "nao-e-email" }).success,
      false
    );
    assert.equal(
      supportTicketCreateSchema.safeParse({ ...valid, email: "ana@example.com" }).success,
      true
    );
  });
});
