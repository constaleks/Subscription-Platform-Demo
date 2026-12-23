import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export function GradientText({ className, children }: { className?: string; children: ReactNode }) {
    return (
        <span
            className={cn(
                'bg-linear-to-r from-emerald-600 to-lime-600 bg-clip-text text-transparent dark:from-emerald-400 dark:to-lime-300',
                className,
            )}>
            {children}
        </span>
    );
}
