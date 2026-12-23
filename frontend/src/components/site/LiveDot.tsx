import { cn } from '@/lib/utils';

export function LiveDot({ className }: { className?: string }) {
    return (
        <span className={cn('relative flex size-2 shrink-0', className)} aria-hidden>
            <span className="absolute inline-flex size-full rounded-full bg-current opacity-75 motion-safe:animate-ping" />
            <span className="relative inline-flex size-2 rounded-full bg-current" />
        </span>
    );
}

export function LiveBadge() {
    return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-primary/20 dark:text-emerald-400">
            <LiveDot />
            Live
        </span>
    );
}
