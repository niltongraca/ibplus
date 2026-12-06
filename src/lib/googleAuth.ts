import { createHash, randomBytes, timingSafeEqual } from "crypto";

// OAuth 2.0 / OpenID Connect com a Google, sem dependências extra.
// O fluxo usa PKCE (S256) + state, para resistir a interceção do code e a CSRF.

export const GOOGLE_AUTHORIZATION_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
export const GOOGLE_USERINFO_ENDPOINT = "https://openidconnect.googleapis.com/v1/userinfo";

export const GOOGLE_OAUTH_COOKIES = {
  state: "ibplus_oauth_state",
  verifier: "ibplus_oauth_verifier",
  redirect: "ibplus_oauth_redirect",
} as const;

export const GOOGLE_OAUTH_MAX_AGE = 10 * 60; // 10 minutos

/** Só expõe o botão de login quando existem credenciais configuradas. */
export function isGoogleAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

/**
 * Aceita apenas caminhos internos. Impede open redirect (`//` e `/\`),
 * esquemas (`https:`) e caracteres de controlo.
 */
export function safeRedirectPath(
  value: string | null | undefined,
  fallback = "/gestao/dashboard"
): string {
  if (!value) return fallback;
  const path = value.trim();
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return fallback;
  if (path.includes("\\") || /[\u0000-\u001F\u007F]/.test(path)) return fallback;
  return path;
}

/** Restrição opcional a um domínio (ex.: utilizadores internos da empresa). */
export function isGoogleEmailAllowed(email: string): boolean {
  const domain = process.env.GOOGLE_ALLOWED_DOMAIN?.trim().toLowerCase();
  if (!domain) return true;
  return email.trim().toLowerCase().endsWith(`@${domain}`);
}

export function generateOAuthState(): string {
  return randomBytes(24).toString("base64url");
}

export function generatePkceVerifier(): string {
  return randomBytes(32).toString("base64url");
}

export function pkceChallenge(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

/** Comparação em tempo constante do state devolvido pela Google. */
export function statesMatch(expected: string | undefined | null, actual: string | undefined | null): boolean {
  if (!expected || !actual || expected.length !== actual.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(actual));
}

/** URL pública canónica: variável configurada > origem do pedido > localhost. */
export function getAppUrl(requestUrl?: string): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  if (requestUrl) {
    try {
      const url = new URL(requestUrl);
      return `${url.protocol}//${url.host}`;
    } catch {
      // cai para localhost
    }
  }
  return "http://localhost:3000";
}

export function googleAuthorizationUrl(params: {
  state: string;
  verifier: string;
  redirectUri: string;
}): string {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new Error("GOOGLE_CLIENT_ID não está definida.");

  const url = new URL(GOOGLE_AUTHORIZATION_ENDPOINT);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", params.state);
  url.searchParams.set("code_challenge", pkceChallenge(params.verifier));
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("access_type", "online");
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}
