import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { getClientIp, checkRateLimit, rateLimitResponse } from "@/lib/rateLimit";
import { parseBody } from "@/lib/validations/helpers";
import { supportTicketCreateSchema } from "@/lib/validations/admin";
import { sendEmail, supportTicketEmail } from "@/lib/email";

/** Endereço que recebe os relatos de bugs/erros. Configurável por env. */
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || "geralibuka47@gmail.com";

function randomBlock(length = 5): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem caracteres ambíguos
  let out = "";
  for (let i = 0; i < length; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

function newTicketNumber(): string {
  return `SUP-${randomBlock()}-${randomBlock()}`;
}

export async function GET() {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const tickets = await prisma.supportTicket.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      ticketNumber: true,
      category: true,
      subject: true,
      status: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ tickets });
}

export async function POST(request: Request) {
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  try {
    const ip = getClientIp(request);
    const check = await checkRateLimit(`support:${user.id}:${ip}`, "medium");
    if (!check.allowed) return rateLimitResponse(check.retryAfter!);

    const parsed = await parseBody(request, supportTicketCreateSchema);
    if ("error" in parsed) return parsed.error;
    const { category, subject, message, pageUrl, name, email } = parsed.data;

    const company = user.companyId
      ? await prisma.company.findUnique({ where: { id: user.companyId }, select: { name: true } })
      : null;

    // Rede de segurança: em caso extremo de colisão, tenta novamente.
    let ticket = null;
    for (let attempt = 0; attempt < 3 && !ticket; attempt++) {
      try {
        ticket = await prisma.supportTicket.create({
          data: {
            ticketNumber: newTicketNumber(),
            userId: user.id,
            companyId: user.companyId ?? null,
            name: (name || user.name || "Utilizador IBPlus").slice(0, 120),
            email: (email || user.email).slice(0, 150),
            category,
            subject,
            message,
            pageUrl: pageUrl || null,
            userAgent: (request.headers.get("user-agent") || "").slice(0, 500) || null,
          },
        });
      } catch (err: any) {
        // P2002 = colisão no ticketNumber; volta a tentar. Outros erros sobem.
        if (err?.code !== "P2002") throw err;
      }
    }

    if (!ticket) {
      return NextResponse.json({ error: "Não foi possível registar o pedido. Tente novamente." }, { status: 500 });
    }

    const mail = supportTicketEmail({
      ticketNumber: ticket.ticketNumber,
      category,
      subject,
      message,
      name: ticket.name,
      email: ticket.email,
      accountType: user.accountType,
      companyName: company?.name ?? null,
      userId: user.id,
      companyId: user.companyId,
      pageUrl: pageUrl || null,
      userAgent: ticket.userAgent,
    });

    const sent = await sendEmail(SUPPORT_EMAIL, mail.subject, mail.html);

    return NextResponse.json(
      {
        ticket: {
          id: ticket.id,
          ticketNumber: ticket.ticketNumber,
          status: ticket.status,
          createdAt: ticket.createdAt,
        },
        // O relato fica sempre guardado; `emailSent` indica se o aviso automático saiu.
        emailSent: sent.success,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Erro ao enviar o relato. Tente novamente." }, { status: 500 });
  }
}
