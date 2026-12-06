import QRCode from "qrcode";

// O QR contém apenas o código canónico do bilhete (`IB-XXXXX-XXXXX`).
// Assim funciona com qualquer leitor de QR e continua a ser compatível com o
// campo de check-in existente; o servidor também aceita um URL com `?code=`
// (ver `parseTicketCodePayload`) para leitores que devolvem links.
const QR_OPTIONS = {
  type: "image/png",
  width: 256,
  margin: 1,
  errorCorrectionLevel: "M",
  color: { dark: "#0f172a", light: "#ffffff" },
} as const;

/** Data-URL PNG do QR do bilhete, para uso em `<img>` e em emails. */
export async function ticketQrDataUrl(code: string): Promise<string> {
  return QRCode.toDataURL(code, QR_OPTIONS);
}
