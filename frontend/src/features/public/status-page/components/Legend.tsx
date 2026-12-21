import type { StatusBucket } from '@/types/models';
import { cn } from '@/lib/utils';
import { BAR_LEVELS } from '../levels';

export function Legend({ bucket }: { bucket: StatusBucket }) {
    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            {Object.values(BAR_LEVELS).map((level) => (
                <span key={level.label} className="inline-flex items-center gap-1.5">
                    <span className={cn('size-2.5 rounded-[2px]', level.className)} aria-hidden />
                    {level.label}
                </span>
            ))}
            <span className="sm:ml-auto">{bucket === 'day' ? 'One bar per day (UTC)' : 'One bar per hour'} · minor: down under 1% of it</span>
        </div>
    );
}
