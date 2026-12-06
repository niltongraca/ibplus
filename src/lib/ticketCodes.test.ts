import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { normalizeTicketCode, parseTicketCodePayload } from "./ticketCodes";

describe("ticketCodes", () => {
  it("normaliza códigos com espaços e caixa mista", () => {
    assert.equal(normalizeTicketCode(" ib-abcde-23456 "), "IB-ABCDE-23456");
    assert.equal(normalizeTicketCode("IB-ABCDE"), null);
    assert.equal(normalizeTicketCode(null), null);
  });

  it("aceita o conteúdo simples lido pelo scanner", () => {
    assert.equal(parseTicketCodePayload("IB-ABCDE-23456"), "IB-ABCDE-23456");
  });

  it("aceita um URL com o código em `code`", () => {
    assert.equal(
      parseTicketCodePayload("https://app.example/checkin?code=ib-abcde-23456&utm=qr"),
      "IB-ABCDE-23456"
    );
  });

  it("rejeita payloads sem código válido", () => {
    assert.equal(parseTicketCodePayload(""), null);
    assert.equal(parseTicketCodePayload("QR-QUALQUER"), null);
    assert.equal(parseTicketCodePayload("https://app.example/checkin"), null);
  });
});
