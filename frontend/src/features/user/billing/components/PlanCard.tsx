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
        <Card className={cn('flex flex-col', highlighted && 'ring-2 ring-primary')}>
            <CardHeader>
                <CardDescription>{name}</CardDescription>
                <CardTitle className="text-3xl font-semibold tabular-nums">
                    {price}
                    <span className="text-base font-normal text-muted-foreground">{period}</span>
                </CardTitle>
                {isCurrent && (
                    <CardAction>
                        <Badge variant="secondary">Current plan</Badge>
                    </CardAction>
                )}
            </CardHeader>
            <CardContent className="flex-1">
                <ul className="flex flex-col gap-2 text-sm">
                    {features.map((feature) => (
                        <li key={feature} className="flex items-center gap-2">
                            <CheckIcon className="size-4 text-primary" />
                            {feature}
                        </li>
                    ))}
                </ul>
            </CardContent>
            {children && <CardFooter className="flex-col items-stretch gap-2">{children}</CardFooter>}
        </Card>
    );
}
