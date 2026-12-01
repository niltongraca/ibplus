import { createHmac, timingSafeEqual } from "crypto";
import { safeRedirectPath } from "./googleAuth";
import { getJwtSecret } from "./secrets";

// Token de curta duração para a etapa de ligação de conta. A Google já provou
// a posse do email (`email_verified`); falta provar a posse da conta local
// existente (senha) antes de emitir sessão ou gravar o `sub` na BD.

export const GOOGLE_LINK_COOKIE = "ibplus_google_link";
export const GOOGLE_LINK_MAX_AGE = 10 * 60; // 10 minutos

export interface GoogleLinkPayload {
  email: string;
  sub: string;
  name: string | null;
  picture: string | null;
  redirect: string;
  exp: number;
}

export type GoogleLinkInput = Omit<GoogleLinkPayload, "exp">;

function sign(body: string): string {
  return createHmac("sha256", getJwtSecret()).update(body).digest("base64url");
}

export function createGoogleLinkToken(input: GoogleLinkInput): string {
  const payload: GoogleLinkPayload = {
    ...input,
    email: input.email.trim().toLowerCase(),
    redirect: safeRedirectPath(input.redirect),
    exp: Math.floor(Date.now() / 1000) + GOOGLE_LINK_MAX_AGE,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function verifyGoogleLinkToken(token: string | null | undefined): GoogleLinkPayload | null {
  if (!token) return null;

  const [body, signature] = token.split(".");
  if (!body || !signature) return null;

  const expected = Buffer.from(sign(body));
  const received = Buffer.from(signature);
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as GoogleLinkPayload;
    if (
      !payload.email ||
      !payload.sub ||
      typeof payload.exp !== "number" ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return { ...payload, redirect: safeRedirectPath(payload.redirect) };
  } catch {
    return null;
  }
}
