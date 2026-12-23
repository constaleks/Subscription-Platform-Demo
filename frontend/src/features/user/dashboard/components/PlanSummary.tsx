import { Link } from 'react-router-dom';
import { cn } from 'cn';

import type { User } from '@/types/models';
import { formatDate } from '@/features/user/billing/format';
import { StatusBadge } from '@/components/user/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function PlanSummary({ user, className }: { user: User; className?: string }) {
    const { plan, subscription } = user;
    const isPro = plan.key === 'pro';
    const cancelled = subscription?.on_grace_period ?? false;
    const fastestMinutes = Math.min(...plan.allowed_intervals) / 60;

    let status: string;
    if (!subscription) {
        status = 'Upgrade for more monitors, faster checks and a longer history.';
    } else if (cancelled && subscription.ends_at) {
        status = `Ends on ${formatDate(subscription.ends_at)}. You keep Pro until then.`;
    } else if (subscription.pending_switch?.effective_at) {
        status = `Switches to ${subscription.pending_switch.interval ?? 'another'} billing on ${formatDate(subscription.pending_switch.effective_at)}.`;
    } else {
        status = 'Renews automatically.';
    }

    return (
        <Card className={cn('@container/card', className)}>
            <CardHeader>
                <CardDescription className="text-xs font-medium tracking-wider uppercase">Your plan</CardDescription>
                <CardTitle className="text-2xl font-semibold tracking-tight @[250px]/card:text-3xl">
                    {isPro ? 'Pro' : 'Free'}
                    {subscription?.interval && (
                        <span className="font-normal text-muted-foreground"> · {subscription.interval === 'monthly' ? 'Monthly' : 'Yearly'}</span>
                    )}
                </CardTitle>
                {subscription && (
                    <CardAction>
                        <StatusBadge tone={cancelled ? 'warning' : 'success'}>{cancelled ? 'Cancelled' : 'Active'}</StatusBadge>
                    </CardAction>
                )}
            </CardHeader>
            <CardContent className="mt-auto flex flex-col items-start gap-4 text-sm text-muted-foreground">
                <div className="flex flex-col gap-1">
                    <p className="font-medium text-foreground">{status}</p>
                    <p>
                        Up to {plan.max_monitors} monitors · checks every {fastestMinutes} min · {plan.retention_days} days of history
                    </p>
                </div>
                <Button
                    className={cn(!isPro && 'shadow-md shadow-primary/25')}
                    render={<Link to="/billing" />}
                    nativeButton={false}
                    variant={isPro ? 'outline' : 'default'}>
                    {isPro ? 'Manage billing' : 'Upgrade to Pro'}
                </Button>
            </CardContent>
        </Card>
    );
}
