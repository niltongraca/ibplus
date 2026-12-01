import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "crypto";
import { createGoogleLinkToken, verifyGoogleLinkToken } from "./googleLink";

const savedSecret = process.env.JWT_SECRET;

before(() => {
  process.env.JWT_SECRET = "google-link-test-secret";
});

after(() => {
  if (savedSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = savedSecret;
});

function resign(body: string): string {
  const signature = createHmac("sha256", "google-link-test-secret").update(body).digest("base64url");
  return `${body}.${signature}`;
}

describe("googleLink", () => {
  it("verifica um token válido e normaliza email/redirect", () => {
    const token = createGoogleLinkToken({
      email: " User@Example.COM ",
      sub: "google-sub-123",
      name: "Utilizador",
      picture: null,
      redirect: "/gestao/dashboard",
    });

    const payload = verifyGoogleLinkToken(token);
    assert.ok(payload);
    assert.equal(payload.email, "user@example.com");
    assert.equal(payload.sub, "google-sub-123");
    assert.equal(payload.redirect, "/gestao/dashboard");
  });

  it("bloqueia open redirect mesmo dentro do token assinado", () => {
    const token = createGoogleLinkToken({
      email: "user@example.com",
      sub: "google-sub-123",
      name: null,
      picture: null,
      redirect: "https://evil.example",
    });

    assert.equal(verifyGoogleLinkToken(token)?.redirect, "/gestao/dashboard");
  });

  it("rejeita token alterado", () => {
    const token = createGoogleLinkToken({
      email: "user@example.com",
      sub: "google-sub-123",
      name: null,
      picture: null,
      redirect: "/",
    });

    assert.equal(verifyGoogleLinkToken(`${token}x`), null);
    assert.equal(verifyGoogleLinkToken("abc.def"), null);
  });

  it("rejeita token expirado", () => {
    const token = createGoogleLinkToken({
      email: "user@example.com",
      sub: "google-sub-123",
      name: null,
      picture: null,
      redirect: "/",
    });
    const body = token.split(".")[0];
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    payload.exp = Math.floor(Date.now() / 1000) - 1;
    const expired = resign(Buffer.from(JSON.stringify(payload)).toString("base64url"));

    assert.equal(verifyGoogleLinkToken(expired), null);
  });
});
