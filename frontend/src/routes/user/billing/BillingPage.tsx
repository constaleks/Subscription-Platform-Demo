import type { BillingInterval } from '@/types/models';
import { useState } from 'react';
import { Loader2Icon } from 'lucide-react';

import { UserLayout } from '@/components/layout/UserLayout';
import { useAuthStore } from '@/features/user/auth/authStore';
import { PlanCard } from '@/features/user/billing/components/PlanCard';
import { PLAN_FEATURES, PRO_PRICES } from '@/features/user/billing/plans';
import { useBillingActions, useCheckoutReturn } from '@/features/user/billing/useBilling';
import { Button } from '@/components/ui/button';
import { SubscriptionCard } from '@/features/user/billing/components/SubscriptionCard';
import { SwitchIntervalDialog } from '@/features/user/billing/components/SwitchIntervalDialog';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export function BillingPage() {
    const user = useAuthStore((s) => s.user);
    const activating = useCheckoutReturn();
    const { pending, subscribe, cancel, resume, openPortal, switchTo, keepCurrent } = useBillingActions();
    const [billingInterval, setBillingInterval] = useState<BillingInterval>('monthly');
    const [confirmCancel, setConfirmCancel] = useState(false);
    const [switchOpen, setSwitchOpen] = useState(false);
    const [switchTarget, setSwitchTarget] = useState<BillingInterval>('yearly');

    if (!user) return null;

    const subscription = user.subscription;
    const isPro = user.plan.key === 'pro';
    // A Pro user sees the price they actually pay; a Free user sees the selected one
    const proPrice = PRO_PRICES[subscription?.interval ?? billingInterval];

    return (
        <UserLayout>
            <div className="@container/main flex flex-col gap-4 md:gap-6">
                <div>
                    <h1 className="text-lg font-semibold">Billing</h1>
                    <p className="text-sm text-muted-foreground">Stripe test mode: use a test card, no real money is charged.</p>
                </div>

                {activating && (
                    <div className="flex items-center gap-2 rounded-lg border p-4 text-sm">
                        <Loader2Icon className="size-4 animate-spin" />
                        Payment received. Waiting for Stripe to confirm your subscription…
                    </div>
                )}

                {subscription && (
                    <SubscriptionCard
                        subscription={subscription}
                        pending={pending}
                        onCancel={() => setConfirmCancel(true)}
                        onResume={resume}
                        onManage={openPortal}
                        onSwitch={(target) => {
                            setSwitchTarget(target);
                            setSwitchOpen(true);
                        }}
                        onKeep={keepCurrent}
                    />
                )}

                {!isPro && (
                    <div className="flex items-center gap-1 self-start rounded-lg border p-1" role="group" aria-label="Billing interval">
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
                )}

                <div className="grid grid-cols-1 gap-4 @xl/main:grid-cols-2">
                    <PlanCard name="Free" price="€0" period="/month" features={PLAN_FEATURES.free} isCurrent={!isPro} />

                    <PlanCard
                        name="Pro"
                        price={proPrice.amount}
                        period={proPrice.period}
                        features={PLAN_FEATURES.pro}
                        isCurrent={isPro}
                        highlighted={!isPro}>
                        {!isPro && (
                            <Button
                                className="cursor-pointer"
                                disabled={pending !== null || activating}
                                onClick={() => subscribe(billingInterval)}>
                                {pending === 'checkout' && <Loader2Icon className="animate-spin" />}
                                Upgrade to Pro
                            </Button>
                        )}
                    </PlanCard>
                </div>
            </div>

            <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Cancel your Pro subscription?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You keep Pro until the end of the current billing period, then move to Free. Monitors beyond the Free limit will
                            be paused. You can resume any time before the period ends.
                            {subscription?.pending_switch && ' Your scheduled switch to monthly billing will be dropped.'}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="cursor-pointer">Keep Pro</AlertDialogCancel>
                        <AlertDialogAction
                            className="cursor-pointer"
                            variant="destructive"
                            onClick={() => {
                                setConfirmCancel(false);
                                cancel();
                            }}>
                            Cancel subscription
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <SwitchIntervalDialog
                open={switchOpen}
                onOpenChange={setSwitchOpen}
                target={switchTarget}
                onConfirm={(preview) => {
                    setSwitchOpen(false);
                    switchTo(switchTarget, preview);
                }}
            />
        </UserLayout>
    );
}
