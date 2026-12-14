import { prisma } from "@/lib/prisma";
import { getAccountSteps as getAccountStepsConfig, isBusinessType, type StepContext } from "@/config/accountSteps";

export interface AccountStepItem {
  key: string;
  label: string;
  description: string;
  icon: string;
  tab: string;
  done: boolean;
}

export interface AccountStepsResult {
  steps: AccountStepItem[];
  total: number;
  done: number;
  pending: number;
  percent: number;
  completed: boolean;
  /** Próximo passo pendente, para retomar a configuração num clique. */
  nextStep: AccountStepItem | null;
}

export async function getAccountSteps(userId: string, accountType: string): Promise<AccountStepsResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      avatar: true,
      coverPhoto: true,
      phone: true,
      profile: {
        select: {
          descricao: true,
          endereco: true,
          provincia: true,
          telefone: true,
        },
      },
      company: {
        select: {
          name: true,
          nif: true,
          email: true,
          phone: true,
          address: true,
          provinciaOperacao: true,
          horarioFuncionamento: true,
          descricaoLoja: true,
          sobreNos: true,
          whatsappStore: true,
        },
      },
      companyProfile: {
        select: {
          descricao: true,
          nif: true,
        },
      },
      ngoProfile: {
        select: {
          missao: true,
          areaActuacao: true,
        },
      },
      educationProfile: {
        select: {
          nomeInstituicao: true,
          cursos: true,
        },
      },
    },
  });

  if (!user) {
    return { steps: [], total: 0, done: 0, pending: 0, percent: 100, completed: true, nextStep: null };
  }

  const ctx: StepContext = {
    accountType: accountType as StepContext["accountType"],
    user,
    profile: user.profile,
    company: user.company,
    companyProfile: user.companyProfile,
    ngoProfile: user.ngoProfile,
    educationProfile: user.educationProfile,
  };

  const steps = getAccountStepsConfig(ctx.accountType).map((step) => ({
    key: step.key,
    label: step.label,
    description: step.description,
    icon: step.icon,
    tab: step.tab,
    done: step.done(ctx),
  }));

  const done = steps.filter((s) => s.done).length;
  const total = steps.length;
  const pending = total - done;

  return {
    steps,
    total,
    done,
    pending,
    percent: total === 0 ? 100 : Math.round((done / total) * 100),
    completed: pending === 0,
    nextStep: steps.find((s) => !s.done) ?? null,
  };
}

export { isBusinessType };