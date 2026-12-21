import type { OverallStatus } from '@/types/models';
import { cn } from '@/lib/utils';
import { OVERALL_STATUSES } from '../levels';
import { formatUtcTime } from '../format';

export function OverallBanner({ status, generatedAt }: { status: OverallStatus; generatedAt: string }) {
    const meta = OVERALL_STATUSES[status];
    const Icon = meta.icon;

    return (
        <section className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl p-4 ring-1 ring-foreground/10 sm:p-5" aria-label="Current status">
            <Icon className={cn('size-6 shrink-0', meta.className)} aria-hidden />
            <p className="flex-1 text-lg font-semibold">{meta.label}</p>
            <p className="text-sm text-muted-foreground">
                Updated <time dateTime={generatedAt}>{formatUtcTime(generatedAt)}</time>
            </p>
        </section>
    );
}
