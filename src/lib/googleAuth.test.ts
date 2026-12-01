import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import {
  GOOGLE_AUTHORIZATION_ENDPOINT,
  GOOGLE_OAUTH_COOKIES,
  generateOAuthState,
  generatePkceVerifier,
  getAppUrl,
  googleAuthorizationUrl,
  isGoogleAuthConfigured,
  isGoogleEmailAllowed,
  pkceChallenge,
  safeRedirectPath,
  statesMatch,
} from "./googleAuth";

const savedClientId = process.env.GOOGLE_CLIENT_ID;
const savedClientSecret = process.env.GOOGLE_CLIENT_SECRET;
const savedAppUrl = process.env.NEXT_PUBLIC_APP_URL;
const savedSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
const savedDomain = process.env.GOOGLE_ALLOWED_DOMAIN;

before(() => {
  delete process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_CLIENT_SECRET;
  delete process.env.NEXT_PUBLIC_APP_URL;
  delete process.env.NEXT_PUBLIC_SITE_URL;
  delete process.env.GOOGLE_ALLOWED_DOMAIN;
});

function restoreEnv(name: string, value: string | undefined): void {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

after(() => {
  restoreEnv("GOOGLE_CLIENT_ID", savedClientId);
  restoreEnv("GOOGLE_CLIENT_SECRET", savedClientSecret);
  restoreEnv("NEXT_PUBLIC_APP_URL", savedAppUrl);
  restoreEnv("NEXT_PUBLIC_SITE_URL", savedSiteUrl);
  restoreEnv("GOOGLE_ALLOWED_DOMAIN", savedDomain);
});

describe("googleAuth", () => {
  it("só considera a integração configurada com client id e secret", () => {
    assert.equal(isGoogleAuthConfigured(), false);
    process.env.GOOGLE_CLIENT_ID = "client";
    assert.equal(isGoogleAuthConfigured(), false);
    process.env.GOOGLE_CLIENT_SECRET = "secret";
    assert.equal(isGoogleAuthConfigured(), true);
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
  });

  it("aceita apenas redirecionamentos internos", () => {
    assert.equal(safeRedirectPath("/eventos/e1/checkin/IB-AAAAA-BBBBB"), "/eventos/e1/checkin/IB-AAAAA-BBBBB");
    assert.equal(safeRedirectPath("https://evil.example", "/fallback"), "/fallback");
    assert.equal(safeRedirectPath("//evil.example", "/fallback"), "/fallback");
    assert.equal(safeRedirectPath("/\\evil.example", "/fallback"), "/fallback");
    assert.equal(safeRedirectPath("/ok\\evil", "/fallback"), "/fallback");
    assert.equal(safeRedirectPath("/ok\nSet-Cookie: x=1", "/fallback"), "/fallback");
    assert.equal(safeRedirectPath(null), "/gestao/dashboard");
  });

  it("restringe o domínio quando GOOGLE_ALLOWED_DOMAIN está definido", () => {
    assert.equal(isGoogleEmailAllowed("ana@ibplus.co.ao"), true);
    process.env.GOOGLE_ALLOWED_DOMAIN = "ibplus.co.ao";
    assert.equal(isGoogleEmailAllowed("ana@ibplus.co.ao"), true);
    assert.equal(isGoogleEmailAllowed("ana@IBPLUS.co.ao"), true);
    assert.equal(isGoogleEmailAllowed("ana@outro.example"), false);
    delete process.env.GOOGLE_ALLOWED_DOMAIN;
  });

  it("gera state e verifier imprevisíveis e o desafio PKCE S256", () => {
    const first = generateOAuthState();
    const second = generateOAuthState();
    assert.notEqual(first, second);
    assert.match(first, /^[A-Za-z0-9_-]{32}$/);

    const verifier = generatePkceVerifier();
    assert.match(verifier, /^[A-Za-z0-9_-]{43}$/);
    assert.equal(pkceChallenge("abc"), "ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0");
  });

  it("compara o state em tempo constante e rejeita valores inválidos", () => {
    const state = "state-abc";
    assert.equal(statesMatch(state, state), true);
    assert.equal(statesMatch(state, "state-abd"), false);
    assert.equal(statesMatch(state, "short"), false);
    assert.equal(statesMatch(undefined, state), false);
    assert.equal(statesMatch(state, null), false);
  });

  it("prefere a URL pública configurada e remove a barra final", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://app.example/";
    assert.equal(getAppUrl("http://localhost:3000/callback"), "https://app.example");
    delete process.env.NEXT_PUBLIC_APP_URL;
    process.env.NEXT_PUBLIC_SITE_URL = "https://site.example";
    assert.equal(getAppUrl("http://localhost:3000/callback"), "https://site.example");
    delete process.env.NEXT_PUBLIC_SITE_URL;
    assert.equal(getAppUrl("http://localhost:3000/callback"), "http://localhost:3000");
    assert.equal(getAppUrl("not a url"), "http://localhost:3000");
  });

  it("constrói a URL de autorização com PKCE e state", () => {
    process.env.GOOGLE_CLIENT_ID = "client-id";
    const url = new URL(
      googleAuthorizationUrl({
        state: "state-123",
        verifier: "verifier-123",
        redirectUri: "https://app.example/api/auth/google/callback",
      })
    );
    assert.equal(url.origin + url.pathname, GOOGLE_AUTHORIZATION_ENDPOINT);
    assert.equal(url.searchParams.get("client_id"), "client-id");
    assert.equal(url.searchParams.get("redirect_uri"), "https://app.example/api/auth/google/callback");
    assert.equal(url.searchParams.get("response_type"), "code");
    assert.equal(url.searchParams.get("scope"), "openid email profile");
    assert.equal(url.searchParams.get("state"), "state-123");
    assert.equal(url.searchParams.get("code_challenge_method"), "S256");
    assert.equal(url.searchParams.get("code_challenge"), pkceChallenge("verifier-123"));
    delete process.env.GOOGLE_CLIENT_ID;
  });

  it("usa cookies temporários dedicados ao fluxo OAuth", () => {
    assert.deepEqual(Object.values(GOOGLE_OAUTH_COOKIES), [
      "ibplus_oauth_state",
      "ibplus_oauth_verifier",
      "ibplus_oauth_redirect",
    ]);
  });
});
