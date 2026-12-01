import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signToken } from "@/lib/auth";
import { ensureCompanyOwner } from "@/lib/ownership";
import { getCompanyPlan } from "@/lib/planLimits";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rateLimit";
import { parseBody } from "@/lib/validations/helpers";
import { googleLinkSchema } from "@/lib/validations/auth";
import { CSRF_COOKIE, CSRF_HEADER, evaluateCsrf } from "@/lib/csrf";
import { isGoogleAuthConfigured } from "@/lib/googleAuth";
import { GOOGLE_LINK_COOKIE, verifyGoogleLinkToken } from "@/lib/googleLink";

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
  password: true,
  tokenVersion: true,
} as const;

/**
 * POST /api/auth/google/link — confirma a senha local e liga a identidade
 * Google (já com email verificado pelo callback) à conta existente.
 *
 * Rota pública por desenho (o utilizador ainda não tem sessão), mas protegida
 * por: cookie OAuth assinado e curto, CSRF double-submit e rate limit.
 */
export async function POST(request: Request) {
  if (!isGoogleAuthConfigured()) {
    return NextResponse.json({ error: "Login com Google indisponível." }, { status: 503 });
  }

  const ip = getClientIp(request);
  const check = await checkRateLimit(`google-link:${ip}`, "strict");
  if (!check.allowed) return rateLimitResponse(check.retryAfter!);

  const cookieStore = await cookies();
  const pending = verifyGoogleLinkToken(cookieStore.get(GOOGLE_LINK_COOKIE)?.value);
  if (!pending) {
    return NextResponse.json(
      { error: "Ligação Google expirada. Tente entrar com Google novamente." },
      { status: 400 }
    );
  }

  const csrfDecision = evaluateCsrf(
    cookieStore.get(CSRF_COOKIE)?.value,
    request.headers.get(CSRF_HEADER)
  );
  if (csrfDecision !== "ok") {
    return NextResponse.json({ error: "Sessão inválida (CSRF)." }, { status: 403 });
  }

  const parsed = await parseBody(request, googleLinkSchema);
  if ("error" in parsed) return parsed.error;

  const user = await prisma.user.findUnique({
    where: { email: pending.email },
    select: userSelect,
  });
  if (!user) {
    return NextResponse.json({ error: "Conta não encontrada." }, { status: 401 });
  }

  if (user.googleSub && user.googleSub !== pending.sub) {
    return NextResponse.json(
      { error: "Esta conta já está associada a outra conta Google." },
      { status: 409 }
    );
  }

  const valid = await bcrypt.compare(parsed.data.password, user.password);
  if (!valid) {
    return NextResponse.json({ error: "Senha incorrecta." }, { status: 401 });
  }

  try {
    await prisma.user.update({
      where: { id: user.id },
      data: { googleSub: pending.sub },
    });
  } catch {
    return NextResponse.json(
      { error: "Esta conta Google já está associada a outra conta." },
      { status: 409 }
    );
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

  const response = NextResponse.json({ success: true, redirect: pending.redirect });
  response.cookies.set("ibplus_session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  response.cookies.delete(GOOGLE_LINK_COOKIE);
  return response;
}
