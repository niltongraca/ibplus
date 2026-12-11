import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { signToken } from "@/lib/auth";
import { ensureCompanyOwner } from "@/lib/ownership";
import { getCompanyPlan } from "@/lib/planLimits";
import { sendEmail, welcomeEmail } from "@/lib/email";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rateLimit";
import {
  GOOGLE_OAUTH_COOKIES,
  GOOGLE_TOKEN_ENDPOINT,
  GOOGLE_USERINFO_ENDPOINT,
  getAppUrl,
  isGoogleAuthConfigured,
  isGoogleEmailAllowed,
  safeRedirectPath,
  statesMatch,
} from "@/lib/googleAuth";
import {
  GOOGLE_LINK_COOKIE,
  GOOGLE_LINK_MAX_AGE,
  createGoogleLinkToken,
} from "@/lib/googleLink";

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
}

interface GoogleUserInfo {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

const userSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  accountType: true,
  plan: true,
  role: true,
  companyId: true,
  googleSub: true,
  tokenVersion: true,
} as const;

type GoogleUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  accountType: string;
  plan: string;
  role: string;
  companyId: string | null;
  googleSub: string | null;
  tokenVersion: number;
};

async function createGoogleUser(email: string, sub: string, profile: GoogleUserInfo): Promise<GoogleUser> {
  const fromEmail = email.split("@")[0] || "Utilizador";
  const name = (profile.name?.trim() || fromEmail).slice(0, 120) || "Utilizador Google";
  // O campo password é obrigatório no modelo: conta criada por OAuth recebe
  // um segredo aleatório e nunca poderá entrar por senha (só via Google).
  const password = await bcrypt.hash(randomBytes(32).toString("base64url"), 10);

  return prisma.$transaction(async (tx) => {
    const company = await tx.company.create({
      data: { name: `${name} (EMPREENDEDOR)` },
    });
    return tx.user.create({
      data: {
        name,
        email,
        password,
        avatar: profile.picture ?? null,
        accountType: "EMPREENDEDOR",
        role: "user",
        companyId: company.id,
        googleSub: sub,
        profile: { create: { nome: name } },
      },
      select: userSelect,
    }) as Promise<GoogleUser>;
  });
}

// Apaga apenas os cookies temporários do OAuth (state/verifier/redirect).
// NÃO apagar aqui o cookie de ligação: em `redirectToLink` é gravado depois
// desta chamada e um delete posterior anularia o token recém-criado.
function clearOAuthCookies(response: NextResponse): void {
  for (const name of Object.values(GOOGLE_OAUTH_COOKIES)) {
    response.cookies.delete(name);
  }
}

// Sucesso/falha terminais do fluxo: limpa também o cookie de ligação pendente.
function clearAuthCookies(response: NextResponse): void {
  clearOAuthCookies(response);
  response.cookies.delete(GOOGLE_LINK_COOKIE);
}

/**
 * Conta local já existe: a Google provou o email, mas falta provar a posse da
 * conta local. Guardamos o perfil Google num cookie assinado e curto e pedimos
 * a senha na página de login — nunca associamos/autenticamos só pelo email.
 */
function redirectToLink(
  appUrl: string,
  input: { email: string; sub: string; name: string | null; picture: string | null; redirect: string }
): NextResponse {
  const loginUrl = new URL("/login", appUrl);
  loginUrl.searchParams.set("googleLink", "1");
  loginUrl.searchParams.set("email", input.email);
  loginUrl.searchParams.set("redirect", input.redirect);

  const response = NextResponse.redirect(loginUrl);
  clearOAuthCookies(response);
  response.cookies.set(GOOGLE_LINK_COOKIE, createGoogleLinkToken(input), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: GOOGLE_LINK_MAX_AGE,
  });
  return response;
}

/**
 * GET /api/auth/google/callback — troca o `code` por tokens, valida o perfil
 * Google (email verificado) e emite a sessão JWT. Contas já ligadas entram
 * directamente; contas locais existentes exigem confirmação de senha.
 */
export async function GET(request: Request) {
  const appUrl = getAppUrl(request.url);
  const fail = (reason: string) => {
    const response = NextResponse.redirect(new URL(`/login?error=${reason}`, appUrl));
    clearAuthCookies(response);
    return response;
  };

  try {
    if (!isGoogleAuthConfigured()) return fail("google-unavailable");

    const ip = getClientIp(request);
    const check = await checkRateLimit(`google-callback:${ip}`, "medium");
    if (!check.allowed) return rateLimitResponse(check.retryAfter!);

    const url = new URL(request.url);
    if (url.searchParams.has("error")) return fail("google-denied");

    const cookieStore = await cookies();
    const expectedState = cookieStore.get(GOOGLE_OAUTH_COOKIES.state)?.value;
    if (!statesMatch(expectedState, url.searchParams.get("state") ?? undefined)) {
      return fail("google-invalid-state");
    }

    const code = url.searchParams.get("code");
    const verifier = cookieStore.get(GOOGLE_OAUTH_COOKIES.verifier)?.value;
    if (!code || !verifier) return fail("google-invalid-request");

    const requestedRedirect = cookieStore.get(GOOGLE_OAUTH_COOKIES.redirect)?.value;
    const redirect = safeRedirectPath(requestedRedirect);
    const redirectUri = `${appUrl}/api/auth/google/callback`;

    const tokenResponse = await fetch(GOOGLE_TOKEN_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
        code_verifier: verifier,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!tokenResponse.ok) return fail("google-token-error");
    const tokens = (await tokenResponse.json()) as GoogleTokenResponse;
    if (!tokens.access_token) return fail("google-token-error");

    const infoResponse = await fetch(GOOGLE_USERINFO_ENDPOINT, {
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!infoResponse.ok) return fail("google-profile-error");
    const profile = (await infoResponse.json()) as GoogleUserInfo;

    if (!profile.sub || !profile.email || profile.email_verified !== true) {
      return fail("google-email-not-verified");
    }
    const sub = profile.sub;
    const email = profile.email.trim().toLowerCase();
    if (!isGoogleEmailAllowed(email)) return fail("google-domain-not-allowed");

    const linkInput = {
      email,
      sub,
      name: profile.name ?? null,
      picture: profile.picture ?? null,
      redirect,
    };

    // Só entra directamente quem já ligou este `sub` a uma conta local.
    let user: GoogleUser | null = await prisma.user.findUnique({
      where: { googleSub: sub },
      select: userSelect,
    });
    let createdNow = false;

    if (!user) {
      const existingByEmail = await prisma.user.findUnique({
        where: { email },
        select: userSelect,
      });

      if (existingByEmail) {
        if (existingByEmail.googleSub && existingByEmail.googleSub !== sub) {
          return fail("google-account-conflict");
        }
        return redirectToLink(appUrl, linkInput);
      }

      try {
        user = await createGoogleUser(email, sub, profile);
        createdNow = true;
        const mail = welcomeEmail(user.name, user.accountType);
        await sendEmail(user.email, mail.subject, mail.html);
      } catch {
        // Corrida entre callbacks com o mesmo email/sub: não autenticamos
        // automaticamente; repetimos a decisão com o estado já gravado.
        user = await prisma.user.findUnique({ where: { googleSub: sub }, select: userSelect });
        if (!user) {
          const raced = await prisma.user.findUnique({ where: { email }, select: userSelect });
          if (!raced) return fail("google-account-error");
          if (raced.googleSub && raced.googleSub !== sub) return fail("google-account-conflict");
          return redirectToLink(appUrl, linkInput);
        }
      }
    }

    const ownerInfo = await ensureCompanyOwner(user);
    const companyPlan = await getCompanyPlan(user);
    const token = await signToken({
      userId: user.id,
      companyId: user.companyId,
      email: user.email,
      role: user.role,
      accountType: user.accountType,
      plan: companyPlan,
      tokenVersion: user.tokenVersion,
      cargoLevel: ownerInfo.cargoLevel,
    });

    // Conta criada agora via Google não passou pelo assistente de cadastro:
    // enviar primeiro para «Completar a Conta» (igual ao registo por email).
    // Se o utilizador pediu explicitamente outro destino, esse é respeitado.
    const destination = createdNow && !requestedRedirect ? "/gestao/configuracao" : redirect;

    const response = NextResponse.redirect(new URL(destination, appUrl));
    response.cookies.set("ibplus_session", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    clearAuthCookies(response);
    return response;
  } catch {
    return fail("google-auth-error");
  }
}
