import type { ReactNode } from 'react';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const DOTS = {
    success: 'bg-success',
    warning: 'bg-warning',
    destructive: 'bg-destructive',
    muted: 'bg-muted-foreground',
};

export type StatusTone = keyof typeof DOTS;

interface StatusBadgeProps {
    tone: StatusTone;
    className?: string;
    children: ReactNode;
}

export function StatusBadge({ tone, className, children }: StatusBadgeProps) {
    return (
        <Badge variant="outline" className={cn('gap-1.5', className)}>
            <span className={cn('size-2 rounded-full', DOTS[tone])} aria-hidden />
            {children}
        </Badge>
    );
}
