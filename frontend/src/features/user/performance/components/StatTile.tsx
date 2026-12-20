import type { ReactNode } from 'react';
import { MinusIcon, TrendingDownIcon, TrendingUpIcon } from 'lucide-react';
import { cn } from 'cn';

import { Badge } from '@/components/ui/badge';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import type { Delta } from '../delta';

/** Grid for a row of tiles, with the subtle gradient the dashboard template used */
export const TILE_GRID =
    'grid grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card';

interface StatTileProps {
    label: string;
    value: ReactNode;
    delta?: Delta | null;
    footer?: ReactNode;
    className?: string;
    /** Extra content under the value, e.g. a meter */
    children?: ReactNode;
}

export function StatTile({ label, value, delta, footer, className, children }: StatTileProps) {
    return (
        <Card className={cn('@container/card', className)}>
            <CardHeader>
                <CardDescription>{label}</CardDescription>
                {/* Proportional figures: tabular-nums makes big standalone numbers look loose */}
                <CardTitle className="text-2xl font-semibold @[250px]/card:text-3xl">{value}</CardTitle>
                {delta && (
                    <CardAction>
                        <DeltaBadge delta={delta} />
                    </CardAction>
                )}
            </CardHeader>
            {children && <CardContent>{children}</CardContent>}
            {footer && <CardFooter className="flex-col items-start gap-1 text-sm text-muted-foreground">{footer}</CardFooter>}
        </Card>
    );
}

function DeltaBadge({ delta }: { delta: Delta }) {
    const Icon = delta.direction === 'up' ? TrendingUpIcon : delta.direction === 'down' ? TrendingDownIcon : MinusIcon;

    return (
        <Badge
            variant="outline"
            className={cn(
                delta.better === true && 'text-emerald-700 dark:text-emerald-400',
                delta.better === false && 'text-destructive',
            )}>
            <Icon />
            {delta.text}
            <span className="sr-only">
                {delta.better === null ? '' : delta.better ? ', better, ' : ', worse, '}
                {delta.context}
            </span>
        </Badge>
    );
}
