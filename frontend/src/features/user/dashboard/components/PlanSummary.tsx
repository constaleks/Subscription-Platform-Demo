import { Link } from 'react-router-dom';
import { cn } from 'cn';

import type { User } from '@/types/models';
import { formatDate } from '@/features/user/billing/format';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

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
        <Card className={className}>
            <CardHeader>
                <CardDescription>Your plan</CardDescription>
                <CardTitle className="text-xl">
                    {isPro ? 'Pro' : 'Free'}
                    {subscription?.interval && (
                        <span className="font-normal text-muted-foreground"> · {subscription.interval === 'monthly' ? 'Monthly' : 'Yearly'}</span>
                    )}
                </CardTitle>
                {subscription && (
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
                )}
            </CardHeader>
            <CardContent className="flex flex-col gap-1 text-sm text-muted-foreground">
                <p>{status}</p>
                <p>
                    Up to {plan.max_monitors} monitors · checks every {fastestMinutes} min · {plan.retention_days} days of history
                </p>
            </CardContent>
            <CardFooter>
                <Button render={<Link to="/billing" />} nativeButton={false} size="sm" variant={isPro ? 'outline' : 'default'}>
                    {isPro ? 'Manage billing' : 'Upgrade to Pro'}
                </Button>
            </CardFooter>
        </Card>
    );
}
