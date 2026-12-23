import type { BillingInterval, PlanKey } from '@/types/models';

/**
 * Display-only copy of the plans. Limits mirror backend/config/plans.php and prices
 * must match the Pro prices created in the Stripe dashboard (Stripe charges its own
 * amount, so a mismatch here only affects what the page says).
 */
export const PRO_PRICES: Record<BillingInterval, { amount: string; period: string }> = {
    monthly: { amount: '€9', period: '/month' },
    yearly: { amount: '€90', period: '/year' },
};

export const PLAN_FEATURES: Record<PlanKey, string[]> = {
    free: ['3 monitors', 'Checks every 15 minutes', '3 days of history', 'Email alerts', 'Public status page'],
    pro: ['50 monitors', 'Checks every 5 minutes', '90 days of history', 'Email alerts', 'Public status page', 'Priority check queue'],
};
