import { apiFetch } from '../../lib/apiClient';
import type { PlanInterestView } from '../../lib/planInterest';

export async function fetchAccountInterest(): Promise<PlanInterestView | null> {
  const response = await apiFetch('/plan-interest/me');
  if (!response.ok) throw new Error('Não foi possível consultar seu interesse.');
  const body = await response.text();
  if (!body.trim()) return null;
  const view: unknown = JSON.parse(body);
  if (view === null) return null;
  if (typeof view !== 'object' || !('plan' in view) || (view.plan !== 'pro' && view.plan !== 'staff') ||
      !('billingCycle' in view) || (view.billingCycle !== null && view.billingCycle !== 'monthly' && view.billingCycle !== 'annual') ||
      !('createdAt' in view) || typeof view.createdAt !== 'string') {
    throw new Error('Resposta inválida ao consultar seu interesse.');
  }
  return { plan: view.plan, billingCycle: view.billingCycle, createdAt: view.createdAt };
}
