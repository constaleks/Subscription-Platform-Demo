import type { BillingInterval, Subscription } from '@/types/models';

import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/user/StatusBadge';
import { CreditCardIcon, ExternalLinkIcon, Loader2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate } from '../format';

interface SubscriptionCardProps {
    subscription: Subscription;
    pending: string | null;
    onCancel: () => void;
    onResume: () => void;
    onManage: () => void;
    onSwitch: (target: BillingInterval) => void;
    onKeep: () => void;
}

export function SubscriptionCard({ subscription, pending, onCancel, onResume, onManage, onSwitch, onKeep }: SubscriptionCardProps) {
    const { interval, on_grace_period: cancelled, ends_at: endsAt, switchable, pending_switch: pendingSwitch } = subscription;
    const busy = pending !== null;
    const switchTarget: BillingInterval | null = interval === 'monthly' ? 'yearly' : interval === 'yearly' ? 'monthly' : null;

    return (
        <Card>
            <CardHeader>
                <CardDescription className="text-xs font-medium tracking-wider uppercase">Your subscription</CardDescription>
                <CardTitle className="text-2xl font-semibold tracking-tight">
                    Pro
                    {interval && (
                        <span className="font-normal text-muted-foreground"> · {interval === 'monthly' ? 'Monthly' : 'Yearly'}</span>
                    )}
                </CardTitle>
                <CardAction>
                    <StatusBadge tone={cancelled ? 'warning' : 'success'}>{cancelled ? 'Cancelled' : 'Active'}</StatusBadge>
                </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                <p className="text-sm text-muted-foreground">
                    {cancelled && endsAt
                        ? `Your subscription ends on ${formatDate(endsAt)}. You keep Pro features until then.`
                        : pendingSwitch
                          ? `Switches to ${pendingSwitch.interval ?? 'another'} billing${
                                pendingSwitch.effective_at ? ` on ${formatDate(pendingSwitch.effective_at)}` : ' at the end of the period'
                            }. Until then you stay on ${interval ?? 'your current plan'}.`
                          : 'Renews automatically at the end of each billing period.'}
                </p>

                {!switchable && (
                    <p className="text-sm text-muted-foreground">Plan switching is unavailable for your subscription. Contact support.</p>
                )}

                <div className="flex flex-wrap gap-2">
                    {cancelled ? (
                        <Button className="cursor-pointer" disabled={busy} onClick={onResume}>
                            {pending === 'resume' && <Loader2Icon className="animate-spin" />}
                            Resume subscription
                        </Button>
                    ) : (
                        <Button variant="outline" className="cursor-pointer" disabled={busy} onClick={onCancel}>
                            {pending === 'cancel' && <Loader2Icon className="animate-spin" />}
                            Cancel subscription
                        </Button>
                    )}
                    {switchable && pendingSwitch && (
                        <Button variant="outline" className="cursor-pointer" disabled={busy} onClick={onKeep}>
                            {pending === 'keep' && <Loader2Icon className="animate-spin" />}
                            Keep {interval}
                        </Button>
                    )}
                    {switchable && !pendingSwitch && switchTarget && (
                        <Button variant="outline" className="cursor-pointer" disabled={busy} onClick={() => onSwitch(switchTarget)}>
                            {pending === 'switch' && <Loader2Icon className="animate-spin" />}
                            Switch to {switchTarget}
                        </Button>
                    )}
                    <Button variant="ghost" className="cursor-pointer" disabled={busy} onClick={onManage}>
                        {pending === 'portal' ? <Loader2Icon className="animate-spin" /> : <CreditCardIcon />}
                        Payment method & invoices
                        <ExternalLinkIcon className="text-muted-foreground" />
                        <span className="sr-only">(opens in a new tab)</span>
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
