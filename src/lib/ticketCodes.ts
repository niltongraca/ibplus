// Utilitários partilhados entre o cliente (leitor QR) e o servidor (geração
// do QR e emails). Sem dependências externas para não engordar o bundle.

export const TICKET_CODE_PATTERN = /^IB-[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/;

/** Normaliza e valida um código de bilhete `IB-XXXXX-XXXXX`. */
export function normalizeTicketCode(value: string | null | undefined): string | null {
  if (!value) return null;
  const code = value.trim().toUpperCase().replace(/\s+/g, "");
  return TICKET_CODE_PATTERN.test(code) ? code : null;
}

/**
 * Aceita o conteúdo lido pelo scanner: o código simples ou um URL com `?code=`.
 * O segundo formato prepara o caminho para check-in por link sem quebrar os
 * QR codes já impressos com apenas o código.
 */
export function parseTicketCodePayload(value: string): string | null {
  const direct = normalizeTicketCode(value);
  if (direct) return direct;

  try {
    const url = new URL(value.trim());
    return normalizeTicketCode(url.searchParams.get("code"));
  } catch {
    return null;
  }
}
