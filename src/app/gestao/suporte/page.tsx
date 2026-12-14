"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/components/Toast";
import {
  LifeBuoy, Bug, AlertTriangle, Gauge, Lightbulb, HelpCircle,
  Send, CheckCircle2, RefreshCw, Clock, Loader2,
} from "lucide-react";

interface SupportTicketSummary {
  id: string;
  ticketNumber: string;
  category: string;
  subject: string;
  status: string;
  createdAt: string;
}

const CATEGORIES = [
  { value: "BUG", label: "Erro / Bug", icon: Bug, hint: "Algo não funciona como devia." },
  { value: "ERRO_DADOS", label: "Erro em dados", icon: AlertTriangle, hint: "Valores ou registos errados." },
  { value: "DESEMPENHO", label: "Lentidão", icon: Gauge, hint: "A aplicação está lenta." },
  { value: "SUGESTAO", label: "Sugestão", icon: Lightbulb, hint: "Ideia para melhorar o IBPlus+." },
  { value: "OUTRO", label: "Outro", icon: HelpCircle, hint: "Outro tipo de situação." },
] as const;

const STATUS_LABELS: Record<string, string> = {
  ABERTO: "Em análise",
  EM_ANALISE: "Em análise",
  RESOLVIDO: "Resolvido",
  FECHADO: "Fechado",
};

const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label]));

export default function SuportePage() {
  const { user } = useAuth();
  const pathname = usePathname() ?? "";
  const { toast } = useToast();

  const [category, setCategory] = useState<string>("BUG");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [name, setName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ticketNumber: string; emailSent: boolean } | null>(null);
  const [tickets, setTickets] = useState<SupportTicketSummary[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ tickets?: SupportTicketSummary[] }>("/api/support")
      .then((d) => setTickets(d.tickets || []))
      .catch(() => {})
      .finally(() => setLoadingHistory(false));
  }, [user]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || message.trim().length < 10) {
      toast("Preencha o assunto e descreva o problema com pelo menos 10 caracteres.", "error");
      return;
    }
    setSending(true);
    try {
      const pageUrl = typeof window !== "undefined" ? window.location.href : pathname;
      const res = await apiFetch<{
        ticket?: { ticketNumber: string };
        emailSent?: boolean;
      }>("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          subject,
          message,
          pageUrl,
          name: name ?? user?.name ?? undefined,
          email: email ?? user?.email ?? undefined,
        }),
      });
      setResult({
        ticketNumber: res.ticket?.ticketNumber || "",
        emailSent: res.emailSent === true,
      });
      setSubject("");
      setMessage("");
      toast("Relato enviado. Obrigado por ajudar a melhorar o IBPlus+!", "success");
      const list = await apiFetch<{ tickets?: SupportTicketSummary[] }>("/api/support");
      setTickets(list.tickets || []);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao enviar o relato.";
      toast(msg, "error");
    } finally {
      setSending(false);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="page-title flex items-center gap-2">
          <LifeBuoy className="w-6 h-6 text-ib-accent" /> Reportar Problema
        </h1>
        <p className="text-ib-muted text-sm">
          Encontrou um erro ou algo que pode ser melhorado? Conte-nos. O relato chega diretamente à equipa da IBUKA.
        </p>
      </div>

      {result && (
        <div className="card border-green-200 bg-green-50/60 p-5 mb-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-green-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-green-800">Relato registado com sucesso!</p>
              <p className="text-sm text-green-700 mt-1">
                Referência <strong>{result.ticketNumber}</strong>. Vamos analisar o mais breve possível.
              </p>
              {!result.emailSent && (
                <p className="text-xs text-amber-700 mt-1">
                  O relato ficou guardado no sistema. O aviso automático por email não saiu agora, mas a equipa
                  consegue vê-lo no painel de suporte.
                </p>
              )}
              <button
                onClick={() => setResult(null)}
                className="mt-3 text-sm font-medium text-green-700 hover:underline"
              >
                Enviar outro relato
              </button>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={submit} className="card p-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-ib-primary mb-2">Tipo de situação</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {CATEGORIES.map((c) => {
              const Icon = c.icon;
              const active = category === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCategory(c.value)}
                  title={c.hint}
                  className={`flex flex-col items-center gap-1.5 rounded-lg border p-3 text-xs font-medium transition-colors ${
                    active
                      ? "border-ib-accent bg-ib-accent/5 text-ib-accent"
                      : "border-gray-200 text-ib-muted hover:border-gray-300"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-ib-primary mb-1">Assunto *</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            maxLength={200}
            placeholder="Ex.: Não consigo emitir uma factura"
            className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ib-accent/40"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-ib-primary mb-1">Descrição *</label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={6}
            maxLength={5000}
            placeholder="O que estava a fazer? O que aconteceu? Se possível, indique os passos para reproduzir."
            className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ib-accent/40 resize-y"
          />
          <p className="text-xs text-ib-muted mt-1">{message.length}/5000 caracteres</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-ib-primary mb-1">O seu nome</label>
            <input
              type="text"
              value={name ?? user?.name ?? ""}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ib-accent/40"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ib-primary mb-1">Email de contacto</label>
            <input
              type="email"
              value={email ?? user?.email ?? ""}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={150}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ib-accent/40"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between pt-1">
          <p className="text-xs text-ib-muted flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> Incluímos automaticamente a página onde está: {pathname}
          </p>
          <button type="submit" disabled={sending} className="btn btn-primary disabled:opacity-50">
            {sending ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {sending ? "A enviar..." : "Enviar relato"}
          </button>
        </div>
      </form>

      <div className="card mt-6">
        <div className="p-4 border-b border-gray-100">
          <h2 className="font-semibold text-ib-primary flex items-center gap-2">
            <LifeBuoy className="w-4 h-4 text-ib-accent" /> Os meus relatos
          </h2>
        </div>
        {loadingHistory ? (
          <div className="p-8 text-center text-ib-muted flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> A carregar...
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-8 text-center text-ib-muted text-sm">Ainda não enviou nenhum relato.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {tickets.map((t) => (
              <div key={t.id} className="p-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ib-primary truncate">{t.subject}</p>
                  <p className="text-xs text-ib-muted mt-0.5">
                    {CATEGORY_LABELS[t.category] || t.category} · {new Date(t.createdAt).toLocaleString("pt-PT")}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-[11px] text-ib-muted">{t.ticketNumber}</span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-medium border ${
                      t.status === "RESOLVIDO" || t.status === "FECHADO"
                        ? "bg-green-50 text-green-700 border-green-200"
                        : "bg-amber-50 text-amber-700 border-amber-200"
                    }`}
                  >
                    {STATUS_LABELS[t.status] || t.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 bg-ib-accent/5 border border-ib-accent/20 rounded-xl p-4 text-sm text-ib-muted flex items-start gap-2">
        <Lightbulb className="w-4 h-4 text-ib-accent shrink-0 mt-0.5" />
        <span>
          Dica: para erros, descreva o que fez antes de acontecer. Isso ajuda-nos a corrigir mais depressa.
          Para dúvidas de utilização, consulte o <strong>Tutor &amp; Ajuda</strong>.
        </span>
      </div>
    </div>
  );
}
