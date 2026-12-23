import type { ReactNode } from 'react';
import { CheckIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface PlanCardProps {
    name: string;
    price: string;
    period: string;
    features: string[];
    isCurrent: boolean;
    highlighted?: boolean;
    children?: ReactNode;
}

export function PlanCard({ name, price, period, features, isCurrent, highlighted = false, children }: PlanCardProps) {
    return (
        <Card className={cn('flex flex-col', highlighted && 'shadow-xl shadow-primary/10 ring-2 ring-primary')}>
            <CardHeader>
                <CardDescription className="text-xs font-medium tracking-wider uppercase">{name}</CardDescription>
                <CardTitle className="flex items-baseline gap-1 text-4xl font-semibold tracking-tight tabular-nums">
                    {price}
                    <span className="text-base font-normal tracking-normal text-muted-foreground">{period}</span>
                </CardTitle>
                {(isCurrent || highlighted) && (
                    <CardAction>
                        <Badge variant={isCurrent ? 'secondary' : 'default'}>{isCurrent ? 'Current plan' : 'Recommended'}</Badge>
                    </CardAction>
                )}
            </CardHeader>
            <CardContent className="flex-1">
                <ul className="flex flex-col gap-2.5 text-sm">
                    {features.map((feature) => (
                        <li key={feature} className="flex items-center gap-2.5">
                            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-success">
                                <CheckIcon className="size-3.5" strokeWidth={3} aria-hidden />
                            </span>
                            {feature}
                        </li>
                    ))}
                </ul>
            </CardContent>
            {children && <CardFooter className="flex-col items-stretch gap-2">{children}</CardFooter>}
        </Card>
    );
}
