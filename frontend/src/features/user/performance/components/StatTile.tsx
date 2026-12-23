import type { ReactNode } from 'react';
import { MinusIcon, TrendingDownIcon, TrendingUpIcon } from 'lucide-react';
import { cn } from 'cn';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { Delta } from '../delta';

/** Grid for a row of tiles: one column, two from @xl, four from @5xl */
export const TILE_GRID = 'grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-4';

interface StatTileProps {
    label: string;
    value: ReactNode;
    delta?: Delta | null;
    footer?: ReactNode;
    className?: string;
    /** Extra content under the value, e.g. a meter */
    children?: ReactNode;
}

/** Small uppercase label, big number and a coloured change; the context lines sit at the bottom */
export function StatTile({ label, value, delta, footer, className, children }: StatTileProps) {
    return (
        <Card className={cn('@container/card', className)}>
            <CardHeader>
                <CardDescription className="text-xs font-medium tracking-wider uppercase">{label}</CardDescription>
                {/* Proportional figures: tabular-nums makes big standalone numbers look loose */}
                <CardTitle className="text-2xl font-semibold tracking-tight @[250px]/card:text-3xl">{value}</CardTitle>
                {delta && <DeltaCaption delta={delta} />}
            </CardHeader>
            {children && <CardContent>{children}</CardContent>}
            {footer && <CardContent className="mt-auto flex flex-col gap-1 text-sm text-muted-foreground">{footer}</CardContent>}
        </Card>
    );
}

function DeltaCaption({ delta }: { delta: Delta }) {
    const Icon = delta.direction === 'up' ? TrendingUpIcon : delta.direction === 'down' ? TrendingDownIcon : MinusIcon;

    return (
        <p
            className={cn(
                'flex items-center gap-1 text-sm font-medium',
                delta.better === true && 'text-emerald-700 dark:text-emerald-400',
                delta.better === false && 'text-destructive',
                delta.better === null && 'text-muted-foreground',
            )}>
            <Icon className="size-4" aria-hidden />
            {delta.text}
            <span className="sr-only">
                {delta.better === null ? '' : delta.better ? ', better, ' : ', worse, '}
                {delta.context}
            </span>
        </p>
    );
}
