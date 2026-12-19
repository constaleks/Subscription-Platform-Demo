import type { Subscription } from '@/types/models';

import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { CreditCardIcon, Loader2Icon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SubscriptionCardProps {
    subscription: Subscription;
    pending: string | null;
    onCancel: () => void;
    onResume: () => void;
    onManage: () => void;
}

export function SubscriptionCard({ subscription, pending, onCancel, onResume, onManage }: SubscriptionCardProps) {
    const { interval, on_grace_period: cancelled, ends_at: endsAt } = subscription;
    const busy = pending !== null;

    return (
        <Card>
            <CardHeader>
                <CardDescription>Your subscription</CardDescription>
                <CardTitle className="text-xl">
                    Pro
                    {interval && (
                        <span className="font-normal text-muted-foreground"> · {interval === 'monthly' ? 'Monthly' : 'Yearly'}</span>
                    )}
                </CardTitle>
                <CardAction>
                    <span
                        className={cn(
                            'rounded-full px-2 py-0.5 text-xs font-medium',
                            cancelled
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
                        )}>
                        {cancelled ? 'Cancelled' : 'Active'}
                    </span>
                </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                <p className="text-sm text-muted-foreground">
                    {cancelled && endsAt
                        ? `Your subscription ends on ${formatDate(endsAt)}. You keep Pro features until then.`
                        : 'Renews automatically at the end of each billing period.'}
                </p>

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
                    <Button variant="ghost" className="cursor-pointer" disabled={busy} onClick={onManage}>
                        {pending === 'portal' ? <Loader2Icon className="animate-spin" /> : <CreditCardIcon />}
                        Payment method & invoices
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

function formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}
