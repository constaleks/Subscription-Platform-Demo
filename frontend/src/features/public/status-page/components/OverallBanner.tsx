import type { OverallStatus } from '@/types/models';
import { cn } from '@/lib/utils';
import { LiveDot } from '@/components/site/LiveDot';
import { OVERALL_STATUSES } from '../levels';
import { formatUtcTime } from '../format';

export function OverallBanner({ status, generatedAt }: { status: OverallStatus; generatedAt: string }) {
    const meta = OVERALL_STATUSES[status];
    const Icon = meta.icon;

    return (
        <section className={cn('flex items-center gap-4 rounded-xl p-5 ring-1 sm:p-6', meta.tint)} aria-label="Current status">
            <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-full bg-current/15', meta.className)}>
                <Icon className="size-6" aria-hidden />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-lg font-semibold sm:text-xl">{meta.label}</p>
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <LiveDot className={meta.className} />
                    <span>
                        Updated <time dateTime={generatedAt}>{formatUtcTime(generatedAt)}</time>, refreshes every minute
                    </span>
                </p>
            </div>
        </section>
    );
}
