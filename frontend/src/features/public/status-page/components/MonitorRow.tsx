import type { PublicMonitor, StatusBucket } from '@/types/models';
import { cn } from '@/lib/utils';
import { MONITOR_STATUSES } from '../levels';
import { UptimeBars } from './UptimeBars';

export function MonitorRow({ monitor, bucket }: { monitor: PublicMonitor; bucket: StatusBucket }) {
    const status = MONITOR_STATUSES[monitor.status];
    const Icon = status.icon;

    return (
        <li className="flex flex-col gap-2.5 py-4 first:pt-0 last:pb-0">
            <div className="flex items-center justify-between gap-3">
                <h3 className="truncate font-medium">{monitor.name}</h3>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
                    <Icon className={cn('size-4', status.className)} aria-hidden />
                    {status.label}
                </span>
            </div>
            <UptimeBars monitor={monitor} bucket={bucket} />
        </li>
    );
}
