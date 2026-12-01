import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rateLimit";
import {
  GOOGLE_OAUTH_COOKIES,
  GOOGLE_OAUTH_MAX_AGE,
  generateOAuthState,
  generatePkceVerifier,
  getAppUrl,
  googleAuthorizationUrl,
  isGoogleAuthConfigured,
  safeRedirectPath,
} from "@/lib/googleAuth";

/**
 * GET /api/auth/google — inicia o login com Google (OAuth 2.0 + PKCE).
 * Rota pública por desenho: é uma navegação de topo, protegida por `state`,
 * PKCE e cookies temporários httpOnly (não pelo CSRF double-submit da API).
 */
export async function GET(request: Request) {
  const appUrl = getAppUrl(request.url);
  if (!isGoogleAuthConfigured()) {
    return NextResponse.redirect(new URL("/login?error=google-unavailable", appUrl));
  }

  const ip = getClientIp(request);
  const check = await checkRateLimit(`google-auth:${ip}`, "medium");
  if (!check.allowed) return rateLimitResponse(check.retryAfter!);

  const state = generateOAuthState();
  const verifier = generatePkceVerifier();
  const requestedRedirect = new URL(request.url).searchParams.get("redirect");
  const redirect = safeRedirectPath(requestedRedirect);
  const redirectUri = `${appUrl}/api/auth/google/callback`;

  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: GOOGLE_OAUTH_MAX_AGE,
  };

  const response = NextResponse.redirect(
    googleAuthorizationUrl({ state, verifier, redirectUri })
  );
  response.cookies.set(GOOGLE_OAUTH_COOKIES.state, state, options);
  response.cookies.set(GOOGLE_OAUTH_COOKIES.verifier, verifier, options);
  response.cookies.set(GOOGLE_OAUTH_COOKIES.redirect, redirect, options);
  return response;
}
