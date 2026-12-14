import {
  LayoutDashboard,
  Users,
  Package,
  FileText,
  Warehouse,
  ShoppingCart,
  DollarSign,
  TrendingDown,
  BarChart3,
  Settings,
  Gift,
  Megaphone,
  Users2,
  GraduationCap,
  Target,
  Bot,
  Sparkles,
  Calculator,
  FileCheck,
  HandCoins,
  ShieldCheck,
  ClipboardCheck,
  Building2,
  BadgeCheck,
  Ticket,
  HelpCircle,
  LifeBuoy,
  type LucideIcon,
} from "lucide-react";
import type { FeatureKey } from "./permissions";

interface SidebarItem {
  label: string;
  icon: LucideIcon;
  href: string;
  feature?: FeatureKey;
  ownerOnly?: boolean;
}

interface SidebarGroup {
  name: string;
  items: SidebarItem[];
}

const GESTAO = "Gestão";
const FINANCAS = "Finanças";
const CONFIG = "Configurações";

const dashboardItem: SidebarItem = { label: "Dashboard", icon: LayoutDashboard, href: "/gestao/dashboard", feature: "dashboard" };
const perfilItem: SidebarItem = { label: "Perfil", icon: Settings, href: "/gestao/perfil" };
const configuracaoItem: SidebarItem = { label: "Completar Conta", icon: ClipboardCheck, href: "/gestao/configuracao" };
const ajudaItem: SidebarItem = { label: "Tutor & Ajuda", icon: HelpCircle, href: "/gestao/ajuda" };
const suporteItem: SidebarItem = { label: "Reportar Problema", icon: LifeBuoy, href: "/gestao/suporte" };
const relatorioItem: SidebarItem = { label: "Relatório", icon: BarChart3, href: "/gestao/relatorio", feature: "relatorios" };
const cargosItem: SidebarItem = { label: "Cargos", icon: BadgeCheck, href: "/gestao/cargos", ownerOnly: true };
const organizacoesItem: SidebarItem = { label: "Organizações", icon: Building2, href: "/gestao/organizacoes", ownerOnly: true };
const permissoesItem: SidebarItem = { label: "Permissões", icon: ShieldCheck, href: "/rh/permissoes", feature: "rh", ownerOnly: true };
const eventosItem: SidebarItem = { label: "Eventos", icon: Ticket, href: "/eventos", feature: "eventos" };

const SIDEBAR_CONFIG: Record<string, SidebarGroup[]> = {
  EMPREENDEDOR: [
    {
      name: GESTAO,
      items: [
        dashboardItem,
        relatorioItem,
        { label: "Clientes", icon: Users, href: "/gestao/clientes", feature: "clientes" },
        { label: "Serviços", icon: FileText, href: "/gestao/servicos", feature: "servicos" },
        { label: "Vendas", icon: DollarSign, href: "/gestao/vendas", feature: "vendas" },
        eventosItem,
      ],
    },
    {
      name: FINANCAS,
      items: [
        { label: "Resumo Financeiro", icon: BarChart3, href: "/gestao/fluxo-caixa", feature: "fluxo-caixa" },
      ],
    },
    { name: CONFIG, items: [perfilItem, configuracaoItem, ajudaItem, suporteItem] },
  ],

  EMPRESA: [
    {
      name: GESTAO,
      items: [
        dashboardItem,
        relatorioItem,
        { label: "Clientes", icon: Users, href: "/gestao/clientes", feature: "clientes" },
        { label: "Produtos", icon: Package, href: "/gestao/produtos", feature: "produtos" },
        { label: "Serviços", icon: FileText, href: "/gestao/servicos", feature: "servicos" },
        { label: "Stock", icon: Warehouse, href: "/gestao/stock", feature: "stock" },
        { label: "Compras", icon: ShoppingCart, href: "/gestao/compras", feature: "compras" },
        { label: "Vendas", icon: DollarSign, href: "/gestao/vendas", feature: "vendas" },
        eventosItem,
      ],
    },
    {
      name: FINANCAS,
      items: [
        { label: "Fluxo de Caixa", icon: BarChart3, href: "/gestao/fluxo-caixa", feature: "fluxo-caixa" },
        { label: "Despesas", icon: TrendingDown, href: "/gestao/despesas", feature: "despesas" },
        { label: "Orçamentos", icon: Calculator, href: "/finance/orcamentos", feature: "orcamentos" },
        { label: "Faturação", icon: FileCheck, href: "/finance/faturacao", feature: "faturacao" },
        { label: "Cobranças", icon: HandCoins, href: "/finance/cobrancas", feature: "cobrancas" },
      ],
    },
    {
      name: "CRM",
      items: [
        { label: "Funil de Vendas", icon: Target, href: "/crm/funil-vendas", feature: "crm" },
      ],
    },
    {
      name: "IA",
      items: [
        { label: "Assistente", icon: Bot, href: "/ia/assistente", feature: "ia" },
        { label: "Recomendações", icon: Sparkles, href: "/ia/recomendacoes", feature: "ia" },
      ],
    },
    {
      name: "RH",
      items: [
        { label: "Funcionários", icon: Users2, href: "/rh/funcionarios", feature: "rh" },
        cargosItem,
        permissoesItem,
      ],
    },
    {
      name: "Marketing",
      items: [
        { label: "Campanhas", icon: Megaphone, href: "/marketing/campanhas", feature: "marketing" },
      ],
    },
    { name: CONFIG, items: [perfilItem, configuracaoItem, organizacoesItem, ajudaItem, suporteItem] },
  ],

  ONG: [
    {
      name: GESTAO,
      items: [
        dashboardItem,
        relatorioItem,
        { label: "Beneficiários", icon: Users, href: "/gestao/clientes", feature: "clientes" },
        { label: "Doações", icon: Gift, href: "/gestao/vendas", feature: "vendas" },
        eventosItem,
      ],
    },
    {
      name: "Marketing",
      items: [
        { label: "Campanhas", icon: Megaphone, href: "/marketing/campanhas", feature: "marketing" },
      ],
    },
    {
      name: FINANCAS,
      items: [
        { label: "Resumo Financeiro", icon: BarChart3, href: "/gestao/fluxo-caixa", feature: "fluxo-caixa" },
      ],
    },
    { name: CONFIG, items: [perfilItem, configuracaoItem, organizacoesItem, ajudaItem, suporteItem] },
  ],

  ASSOCIACAO: [
    {
      name: GESTAO,
      items: [
        dashboardItem,
        relatorioItem,
        { label: "Associados", icon: Users, href: "/gestao/clientes", feature: "clientes" },
        eventosItem,
      ],
    },
    {
      name: FINANCAS,
      items: [
        { label: "Resumo Financeiro", icon: BarChart3, href: "/gestao/fluxo-caixa", feature: "fluxo-caixa" },
      ],
    },
    { name: CONFIG, items: [perfilItem, configuracaoItem, organizacoesItem, ajudaItem, suporteItem] },
  ],

  EDUCACAO: [
    {
      name: GESTAO,
      items: [
        dashboardItem,
        relatorioItem,
        { label: "Alunos", icon: GraduationCap, href: "/educacao/alunos", feature: "educacao" },
        eventosItem,
      ],
    },
    {
      name: FINANCAS,
      items: [
        { label: "Resumo Financeiro", icon: BarChart3, href: "/gestao/fluxo-caixa", feature: "fluxo-caixa" },
      ],
    },
    { name: CONFIG, items: [perfilItem, configuracaoItem, organizacoesItem, ajudaItem, suporteItem] },
  ],

  COOPERATIVA: [
    {
      name: GESTAO,
      items: [
        dashboardItem,
        relatorioItem,
        { label: "Cooperados", icon: Users, href: "/gestao/clientes", feature: "clientes" },
        { label: "Produtos", icon: Package, href: "/gestao/produtos", feature: "produtos" },
        { label: "Stock", icon: Warehouse, href: "/gestao/stock", feature: "stock" },
        eventosItem,
      ],
    },
    {
      name: FINANCAS,
      items: [
        { label: "Resumo Financeiro", icon: BarChart3, href: "/gestao/fluxo-caixa", feature: "fluxo-caixa" },
      ],
    },
    { name: CONFIG, items: [perfilItem, configuracaoItem, organizacoesItem, ajudaItem, suporteItem] },
  ],
};

export function getSidebarConfig(accountType: string): SidebarGroup[] {
  return SIDEBAR_CONFIG[accountType] || SIDEBAR_CONFIG.EMPREENDEDOR;
}
