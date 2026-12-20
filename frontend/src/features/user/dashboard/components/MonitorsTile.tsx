import { TriangleAlertIcon } from 'lucide-react';
import { cn } from 'cn';

import type { Monitor } from '@/types/models';
import { StatTile } from '@/features/user/performance/components/StatTile';

export function MonitorsTile({ monitors, maxMonitors }: { monitors: Monitor[]; maxMonitors: number }) {
    const total = monitors.length;
    const active = monitors.filter((monitor) => monitor.is_active).length;
    const pausedByPlan = monitors.filter((monitor) => !monitor.is_active && monitor.paused_reason === 'plan_limit').length;
    const atLimit = total >= maxMonitors;
    const share = maxMonitors > 0 ? Math.min(100, (total / maxMonitors) * 100) : 100;

    return (
        <StatTile
            label="Monitors"
            value={total.toLocaleString()}
            footer={
                <>
                    <span className="font-medium text-foreground">
                        {active} active · {total - active} paused
                    </span>
                    {pausedByPlan > 0 && <span>{pausedByPlan} paused by the plan limit</span>}
                </>
            }>
            <div className="flex flex-col gap-1.5">
                <div
                    role="meter"
                    aria-label="Monitors used on your plan"
                    aria-valuemin={0}
                    aria-valuemax={maxMonitors}
                    aria-valuenow={total}
                    className={cn(
                        'h-2 overflow-hidden rounded-full',
                        atLimit ? 'bg-amber-100 dark:bg-amber-500/25' : 'bg-[#cce3fd] dark:bg-[#338ced]/25',
                    )}>
                    <div
                        className={cn('h-full rounded-full', atLimit ? 'bg-amber-500' : 'bg-[#257de0] dark:bg-[#338ced]')}
                        style={{ width: `${share}%` }}
                    />
                </div>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    {atLimit && <TriangleAlertIcon className="size-3.5 text-amber-600 dark:text-amber-400" />}
                    {total} of {maxMonitors} on your plan{atLimit && ', limit reached'}
                </p>
            </div>
        </StatTile>
    );
}
