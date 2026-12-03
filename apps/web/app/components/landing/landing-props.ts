import { isFreeAlphaMode } from '../../lib/runtime-mode';
import { FAQ_ITEMS, type FaqItem } from './faq-data';
import { annualTotal, formatBRL, PLAN_PRICES } from './pricing-data';

export interface LandingProps {
  isFreeAlphaMode: boolean;
  proMonthlyLabel: string;
  proAnnualMonthlyLabel: string;
  proAnnualTotalLabel: string;
  faqItems: FaqItem[];
}

export function getLandingProps(): LandingProps {
  const pro = PLAN_PRICES.pro;
  const proMonthlyLabel = pro.monthly === null ? 'Preço a definir' : formatBRL(pro.monthly);
  const proAnnualMonthlyLabel = pro.annualMonthly === null ? '—' : formatBRL(pro.annualMonthly);
  const proAnnualTotalLabel = pro.annualMonthly === null ? '—' : formatBRL(annualTotal(pro) ?? 0);

  const faqItems = isFreeAlphaMode
    ? FAQ_ITEMS.map((item) =>
        item.question.includes('pagar para começar')
          ? {
              ...item,
              answer:
                'Não. Durante o alfa, o cadastro e a plataforma no plano Iniciante são gratuitos, sem cobrança nem cartão de crédito.',
            }
          : item,
      )
    : FAQ_ITEMS;

  return {
    isFreeAlphaMode,
    proMonthlyLabel,
    proAnnualMonthlyLabel,
    proAnnualTotalLabel,
    faqItems,
  };
}
