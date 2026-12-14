"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import {
  GraduationCap, CheckCircle2, Circle, ArrowRight, LayoutDashboard, Users,
  Package, DollarSign, BarChart3, Bot, Target, Warehouse, FileCheck, Ticket,
  ClipboardCheck, LifeBuoy, Sparkles, X, Lightbulb, Rocket, BookOpen,
} from "lucide-react";

interface FirstStep {
  key: string;
  title: string;
  description: string;
  href: string;
  cta: string;
}

const FIRST_STEPS: FirstStep[] = [
  {
    key: "conta",
    title: "Completar a conta",
    description: "Adicione foto, capa, telefone e descrição para dar credibilidade ao seu negócio.",
    href: "/gestao/configuracao",
    cta: "Completar conta",
  },
  {
    key: "cliente",
    title: "Registar o primeiro cliente",
    description: "Comece por guardar os clientes que já compram consigo.",
    href: "/gestao/clientes",
    cta: "Adicionar cliente",
  },
  {
    key: "produto",
    title: "Criar um produto ou serviço",
    description: "Defina preço e stock para poder vender em poucos cliques.",
    href: "/gestao/produtos",
    cta: "Criar produto",
  },
  {
    key: "venda",
    title: "Registar uma venda",
    description: "Aprenda o fluxo de venda e veja os números no dashboard.",
    href: "/gestao/vendas",
    cta: "Registar venda",
  },
  {
    key: "relatorio",
    title: "Ver o primeiro relatório",
    description: "Perceba o que está a entrar e a sair do seu negócio.",
    href: "/gestao/relatorio",
    cta: "Ver relatório",
  },
];

interface ModuleGuide {
  title: string;
  description: string;
  href: string;
  icon: React.ReactNode;
  tips: string[];
}

const MODULES: ModuleGuide[] = [
  {
    title: "Dashboard",
    description: "A visão rápida do negócio: vendas, despesas, stock e tendências.",
    href: "/gestao/dashboard",
    icon: <LayoutDashboard className="w-5 h-5" />,
    tips: ["Comece o dia aqui para ver o que mudou.", "Use os filtros para analisar períodos."],
  },
  {
    title: "Clientes",
    description: "Guarde contactos, histórico de compras e informações de cada cliente.",
    href: "/gestao/clientes",
    icon: <Users className="w-5 h-5" />,
    tips: ["Preencha o telefone para poder contactar rapidamente.", "Use a pesquisa por nome ou NIF."],
  },
  {
    title: "Produtos e Serviços",
    description: "Catalogue tudo o que vende, com preços e stock.",
    href: "/gestao/produtos",
    icon: <Package className="w-5 h-5" />,
    tips: ["Mantenha o stock actualizado.", "Pode criar serviços além de produtos físicos."],
  },
  {
    title: "Vendas",
    description: "Registe vendas, emita facturas e acompanhe o que foi pago.",
    href: "/gestao/vendas",
    icon: <DollarSign className="w-5 h-5" />,
    tips: ["Escolha o cliente antes dos itens.", "Confirme o pagamento na mesma venda."],
  },
  {
    title: "Stock",
    description: "Controle entradas, saídas e alertas de stock mínimo.",
    href: "/gestao/stock",
    icon: <Warehouse className="w-5 h-5" />,
    tips: ["Defina o stock mínimo para receber alertas.", "Faça compras antes de vender."],
  },
  {
    title: "Financeiro",
    description: "Fluxo de caixa, despesas, orçamentos e cobranças num só lugar.",
    href: "/gestao/fluxo-caixa",
    icon: <BarChart3 className="w-5 h-5" />,
    tips: ["Registe as despesas regularmente.", "Compare entradas e saídas por mês."],
  },
  {
    title: "Faturação",
    description: "Emita facturas profissionais e envie por email ao cliente.",
    href: "/finance/faturacao",
    icon: <FileCheck className="w-5 h-5" />,
    tips: ["Confirme os dados do cliente antes de emitir.", "Guarde o PDF para os seus registos."],
  },
  {
    title: "Relatórios",
    description: "Analise vendas, despesas e desempenho com relatórios claros.",
    href: "/gestao/relatorio",
    icon: <BarChart3 className="w-5 h-5" />,
    tips: ["Use o relatório mensal para decidir.", "Exporte para partilhar com a equipa."],
  },
  {
    title: "Assistente IA",
    description: "Peça recomendações e respostas sobre o seu negócio.",
    href: "/ia/assistente",
    icon: <Bot className="w-5 h-5" />,
    tips: ["Faça perguntas específicas.", "A IA usa os dados da sua empresa."],
  },
  {
    title: "CRM / Funil de Vendas",
    description: "Acompanhe oportunidades até fechar negócio.",
    href: "/crm/funil-vendas",
    icon: <Target className="w-5 h-5" />,
    tips: ["Mova os cartões conforme o cliente avança.", "Registe o próximo contacto na nota."],
  },
  {
    title: "Eventos",
    description: "Crie eventos, venda bilhetes e valide entradas com QR.",
    href: "/eventos",
    icon: <Ticket className="w-5 h-5" />,
    tips: ["Publique o evento para obter o link público.", "Use o check-in por QR no dia do evento."],
  },
  {
    title: "Completar Conta",
    description: "Veja os passos que faltam para activar todas as funções.",
    href: "/gestao/configuracao",
    icon: <ClipboardCheck className="w-5 h-5" />,
    tips: ["Sempre que houver novidades, os passos aparecem aqui.", "Pode voltar quando quiser."],
  },
];

const FAQ = [
  {
    q: "Como começo a usar o IBPlus+?",
    a: "Comece por completar a conta, registar clientes e produtos, e depois registar as vendas. O percurso de primeiros passos acima guia-o por essa ordem.",
  },
  {
    q: "Os meus dados estão seguros?",
    a: "Sim. Cada empresa só vê os seus próprios dados. O acesso é protegido por sessão e permissões por cargo.",
  },
  {
    q: "Como mudo de plano?",
    a: "Vá a Upgrade no menu. Sem gateway automático, o pedido é tratado por transferência e aprovado manualmente pela equipa.",
  },
  {
    q: "Encontrei um erro. O que faço?",
    a: "Use a opção Reportar Problema no menu. O relato fica registado e é enviado directamente para a equipa da IBUKA.",
  },
  {
    q: "Porque é que o meu colega não vê o mesmo menu?",
    a: "O menu depende do tipo de conta, do plano e das permissões do cargo. O dono da conta pode ajustar cargos em Configurações.",
  },
  {
    q: "Posso usar no telemóvel?",
    a: "Sim. A plataforma é responsiva e o menu lateral adapta-se ao ecrã do telemóvel.",
  },
];

const STORAGE_KEY = "ibplus:tutor:progress";

export default function AjudaPage() {
  const { user } = useAuth();
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) setDone(JSON.parse(raw));
      } catch {
        // localStorage indisponível — segue sem progresso guardado.
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function toggleStep(key: string) {
    setDone((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignora
      }
      return next;
    });
  }

  const completedCount = useMemo(
    () => FIRST_STEPS.filter((s) => done[s.key]).length,
    [done]
  );
  const percent = Math.round((completedCount / FIRST_STEPS.length) * 100);
  const nextStep = FIRST_STEPS.find((s) => !done[s.key]) || null;

  const tourStep = FIRST_STEPS[tourIndex];

  return (
    <div>
      <div className="mb-6 flex flex-col sm:flex-row sm:items-start gap-4 sm:justify-between">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-ib-accent" /> Tutor &amp; Ajuda
          </h1>
          <p className="text-ib-muted text-sm">
            {user?.name ? `Olá ${user.name.split(" ")[0]}, ` : ""}aprenda a usar o IBPlus+ passo a passo.
          </p>
        </div>
        <button onClick={() => { setTourIndex(0); setTourOpen(true); }} className="btn btn-primary shrink-0">
          <Rocket className="w-4 h-4" /> Iniciar visita guiada
        </button>
      </div>

      {/* Progresso */}
      <div className="card p-5 mb-6">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <p className="font-semibold text-ib-primary">Percurso de primeiros passos</p>
            <p className="text-xs text-ib-muted mt-0.5">
              {completedCount} de {FIRST_STEPS.length} concluídos
            </p>
          </div>
          <span className="text-2xl font-bold text-ib-accent">{percent}%</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-gray-100 overflow-hidden">
          <div className="h-full bg-ib-accent transition-all duration-500" style={{ width: `${percent}%` }} />
        </div>
        {nextStep ? (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between rounded-lg bg-ib-accent/5 border border-ib-accent/20 p-3">
            <p className="text-sm text-ib-primary">
              <strong>Próximo passo:</strong> {nextStep.title}
            </p>
            <Link href={nextStep.href} className="btn btn-primary shrink-0">
              {nextStep.cta} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-2 text-sm text-green-700">
            <CheckCircle2 className="w-5 h-5" /> Parabéns! Concluiu o percurso de primeiros passos.
          </div>
        )}
      </div>

      {/* Checklist */}
      <div className="grid md:grid-cols-2 gap-3 mb-8">
        {FIRST_STEPS.map((step, i) => {
          const isDone = !!done[step.key];
          return (
            <div key={step.key} className={`card p-4 flex items-start gap-3 ${isDone ? "border-green-200" : ""}`}>
              <button
                type="button"
                onClick={() => toggleStep(step.key)}
                aria-label={isDone ? `Marcar ${step.title} como pendente` : `Marcar ${step.title} como concluído`}
                className="mt-0.5 shrink-0"
              >
                {isDone ? (
                  <CheckCircle2 className="w-6 h-6 text-green-600" />
                ) : (
                  <Circle className="w-6 h-6 text-gray-300 hover:text-ib-accent transition-colors" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-medium ${isDone ? "text-green-700 line-through" : "text-ib-primary"}`}>
                  {i + 1}. {step.title}
                </p>
                <p className="text-xs text-ib-muted mt-0.5">{step.description}</p>
                {!isDone && (
                  <Link href={step.href} className="inline-flex items-center gap-1 text-xs font-medium text-ib-accent mt-1.5 hover:underline">
                    {step.cta} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Módulos */}
      <div className="flex items-center gap-2 mb-4">
        <BookOpen className="w-5 h-5 text-ib-accent" />
        <h2 className="text-xl font-bold text-ib-primary">Guia dos módulos</h2>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
        {MODULES.map((m) => (
          <Link key={m.title} href={m.href} className="card p-4 hover:border-ib-accent/40 transition-colors group">
            <div className="flex items-center gap-2 text-ib-accent">
              {m.icon}
              <p className="font-semibold text-ib-primary group-hover:text-ib-accent transition-colors">{m.title}</p>
            </div>
            <p className="text-xs text-ib-muted mt-1.5">{m.description}</p>
            <ul className="mt-2 space-y-1">
              {m.tips.map((t) => (
                <li key={t} className="text-[11px] text-ib-muted flex items-start gap-1.5">
                  <Sparkles className="w-3 h-3 text-ib-accent/70 shrink-0 mt-0.5" /> {t}
                </li>
              ))}
            </ul>
          </Link>
        ))}
      </div>

      {/* FAQ */}
      <div className="flex items-center gap-2 mb-4">
        <Lightbulb className="w-5 h-5 text-ib-accent" />
        <h2 className="text-xl font-bold text-ib-primary">Perguntas frequentes</h2>
      </div>
      <div className="card divide-y divide-gray-100 mb-6">
        {FAQ.map((item, i) => (
          <div key={item.q}>
            <button
              onClick={() => setOpenFaq(openFaq === i ? null : i)}
              className="w-full text-left p-4 flex items-center justify-between gap-3"
            >
              <span className="text-sm font-medium text-ib-primary">{item.q}</span>
              <ArrowRight className={`w-4 h-4 text-ib-muted shrink-0 transition-transform ${openFaq === i ? "rotate-90" : ""}`} />
            </button>
            {openFaq === i && <p className="px-4 pb-4 text-sm text-ib-muted">{item.a}</p>}
          </div>
        ))}
      </div>

      <div className="bg-ib-accent/5 border border-ib-accent/20 rounded-xl p-4 text-sm text-ib-muted flex items-start gap-2">
        <LifeBuoy className="w-4 h-4 text-ib-accent shrink-0 mt-0.5" />
        <span>
          Não encontrou a resposta? Use <strong>Reportar Problema</strong> no menu e a equipa da IBUKA responde.
        </span>
      </div>

      {/* Visita guiada modal */}
      {tourOpen && tourStep && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50" onClick={() => setTourOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <span className="text-xs font-semibold text-ib-accent uppercase tracking-wide">
                Passo {tourIndex + 1} de {FIRST_STEPS.length}
              </span>
              <button onClick={() => setTourOpen(false)} aria-label="Fechar" className="p-1 rounded hover:bg-gray-100">
                <X className="w-4 h-4 text-ib-muted" />
              </button>
            </div>
            <div className="w-12 h-12 rounded-full bg-ib-accent/10 text-ib-accent flex items-center justify-center mb-3">
              <Rocket className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-ib-primary">{tourStep.title}</h3>
            <p className="text-sm text-ib-muted mt-1">{tourStep.description}</p>
            <div className="flex items-center justify-between gap-2 mt-6">
              <button
                onClick={() => setTourIndex((i) => Math.max(0, i - 1))}
                disabled={tourIndex === 0}
                className="btn disabled:opacity-40"
              >
                Anterior
              </button>
              <div className="flex items-center gap-2">
                {tourIndex < FIRST_STEPS.length - 1 ? (
                  <button onClick={() => setTourIndex((i) => i + 1)} className="btn btn-primary">
                    Seguinte <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <Link href={tourStep.href} onClick={() => setTourOpen(false)} className="btn btn-primary">
                    Começar agora <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
