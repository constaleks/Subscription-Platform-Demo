import type { BillingInterval, PlanKey } from '@/types/models';

import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { useAuthStore } from '@/features/user/auth/authStore';
import { IntervalToggle } from '@/features/user/billing/components/IntervalToggle';
import { PlanCard } from '@/features/user/billing/components/PlanCard';
import { PLAN_FEATURES, PRO_PRICES } from '@/features/user/billing/plans';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SectionHeading } from './SectionHeading';

export function Pricing() {
    const status = useAuthStore((s) => s.status);
    const plan = useAuthStore((s) => s.user?.plan.key);
    const [billingInterval, setBillingInterval] = useState<BillingInterval>('monthly');
    const pro = PRO_PRICES[billingInterval];

    const action = (button: ReactNode) => (status === 'idle' ? <Skeleton className="h-8 w-full" /> : button);

    return (
        <section id="pricing" className="scroll-mt-14">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pt-20 sm:pt-24">
                <SectionHeading
                    eyebrow="Pricing"
                    title="Simple pricing"
                    text="Start free. Upgrade for more monitors, faster checks and longer history.">
                    <div className="mt-3">
                        <IntervalToggle value={billingInterval} onChange={setBillingInterval} />
                    </div>
                </SectionHeading>

                <div className="mx-auto grid w-full max-w-4xl gap-6 md:grid-cols-2">
                    <PlanCard name="Free" price="€0" period="/month" features={PLAN_FEATURES.free} isCurrent={plan === 'free'}>
                        {!plan &&
                            action(
                                <Button variant="outline" render={<Link to="/register" />} nativeButton={false}>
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
        <Button className="shadow-lg shadow-primary/25" render={<Link to="/billing" />} nativeButton={false}>
            Upgrade to Pro
        </Button>
    ) : (
        <Button className="shadow-lg shadow-primary/25" render={<Link to="/register" />} nativeButton={false}>
            Sign up to upgrade
        </Button>
    );
}
