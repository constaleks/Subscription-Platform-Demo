import { ActivityIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

export function LogoMark({ className }: { className?: string }) {
    return (
        <span
            className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-md shadow-primary/30',
                className,
            )}
            aria-hidden>
            <ActivityIcon className="size-4" strokeWidth={2.5} />
        </span>
    );
}
