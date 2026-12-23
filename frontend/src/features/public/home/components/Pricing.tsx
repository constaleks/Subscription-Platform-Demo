import type { BillingInterval, PlanKey } from '@/types/models';

import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { useAuthStore } from '@/features/user/auth/authStore';
import { PlanCard } from '@/features/user/billing/components/PlanCard';
import { PLAN_FEATURES, PRO_PRICES } from '@/features/user/billing/plans';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export function Pricing() {
    const status = useAuthStore((s) => s.status);
    const plan = useAuthStore((s) => s.user?.plan.key);
    const [billingInterval, setBillingInterval] = useState<BillingInterval>('monthly');
    const pro = PRO_PRICES[billingInterval];

    const action = (button: ReactNode) => (status === 'idle' ? <Skeleton className="h-8 w-full" /> : button);

    return (
        <section id="pricing" className="scroll-mt-14 border-t">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-16 sm:py-20">
                <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
                    <div>
                        <h2 className="text-3xl font-semibold tracking-tight">Simple pricing</h2>
                        <p className="mt-2 text-muted-foreground">
                            Start free. Upgrade for more monitors, faster checks and longer history.
                        </p>
                    </div>
                    <div className="flex items-center gap-1 rounded-lg border p-1" role="group" aria-label="Billing interval">
                        {(['monthly', 'yearly'] as const).map((value) => (
                            <Button
                                key={value}
                                size="sm"
                                variant={billingInterval === value ? 'default' : 'ghost'}
                                className="cursor-pointer capitalize"
                                aria-pressed={billingInterval === value}
                                onClick={() => setBillingInterval(value)}>
                                {value}
                            </Button>
                        ))}
                    </div>
                </div>

                <div className="mx-auto grid w-full max-w-4xl gap-4 md:grid-cols-2">
                    <PlanCard name="Free" price="€0" period="/month" features={PLAN_FEATURES.free} isCurrent={plan === 'free'}>
                        {!plan &&
                            action(
                                <Button render={<Link to="/register" />} nativeButton={false}>
                                    Start for free
                                </Button>,
                            )}
                    </PlanCard>
                    <PlanCard
                        name="Pro"
                        price={pro.amount}
                        period={pro.period}
                        features={PLAN_FEATURES.pro}
                        isCurrent={plan === 'pro'}
                        highlighted={plan !== 'pro'}>
                        {action(<ProAction plan={plan} />)}
                    </PlanCard>
                </div>

                <p className="text-center text-sm text-muted-foreground">
                    Stripe test mode: pay with a test card, no real money is charged.
                </p>
            </div>
        </section>
    );
}

function ProAction({ plan }: { plan: PlanKey | undefined }) {
    if (plan === 'pro') {
        return (
            <Button variant="outline" render={<Link to="/billing" />} nativeButton={false}>
                Manage billing
            </Button>
        );
    }

    return plan === 'free' ? (
        <Button render={<Link to="/billing" />} nativeButton={false}>
            Upgrade to Pro
        </Button>
    ) : (
        <Button render={<Link to="/register" />} nativeButton={false}>
            Sign up to upgrade
        </Button>
    );
}
