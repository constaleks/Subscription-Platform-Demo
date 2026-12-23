import type { StatusBarLevel } from '@/types/models';

import { cn } from '@/lib/utils';
import { formatPercent } from '@/lib/format';
import { LiveDot } from '@/components/site/LiveDot';
import { Badge } from '@/components/ui/badge';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BAR_LEVELS } from '@/features/public/status-page/levels';

type Outage = 'minor' | 'major';

const DAYS = 30;
const DAY_SECONDS = 86_400;
const OUTAGE_SECONDS: Record<Outage, number> = { minor: 300, major: 1800 };

// Example made-up history
const SERVICES: Array<{ name: string; outages: Record<number, Outage> }> = [
    { name: 'Website', outages: { 12: 'minor' } },
    { name: 'API', outages: { 4: 'minor', 21: 'major' } },
    { name: 'Checkout', outages: {} },
];

// One bar per day, coloured by the worst outage of any service that day
const BARS: StatusBarLevel[] = Array.from({ length: DAYS }, (_, day) => {
    const outages = SERVICES.map((service) => service.outages[day]);
    return outages.includes('major') ? 'major' : outages.includes('minor') ? 'minor' : 'operational';
});

const downtime = (outages: Outage[]): number => outages.reduce((sum, outage) => sum + OUTAGE_SECONDS[outage], 0);
const ALL_OUTAGES = SERVICES.flatMap((service) => Object.values(service.outages));
const share = (level: Outage): number =>
    (downtime(ALL_OUTAGES.filter((outage) => outage === level)) * 100) / (DAYS * DAY_SECONDS * SERVICES.length);

const DEGRADED = share('minor');
const DOWN = share('major');
const UP = 100 - DEGRADED - DOWN;
const BARS_LABEL = `Daily uptime for the last ${DAYS} days: ${BARS.filter((level) => level === 'minor').length} with a minor outage, ${BARS.filter((level) => level === 'major').length} with a major outage`;

export function ExampleStatusCard() {
    return (
        <Card className="w-full shadow-2xl shadow-primary/10">
            <CardHeader>
                <CardTitle>Acme status</CardTitle>
                <CardDescription className="flex items-center gap-2">
                    <LiveDot className="text-success" />
                    All systems operational
                </CardDescription>
                <CardAction>
                    <Badge variant="outline">Example</Badge>
                </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
                <div className="text-center">
                    <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Uptime · last {DAYS} days</p>
                    <p className="mt-1 text-5xl font-semibold tracking-tight text-success">{formatPercent(UP)}</p>
                </div>

                <div>
                    <div className="flex h-20 gap-1" role="img" aria-label={BARS_LABEL}>
                        {BARS.map((level, day) => (
                            <span key={day} className={cn('min-w-0 flex-1 rounded-xs', BAR_LEVELS[level].className)} />
                        ))}
                    </div>
                    <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                        <span>{DAYS} days ago</span>
                        <span>Daily</span>
                        <span>Today</span>
                    </div>
                </div>

                <dl className="grid grid-cols-3 border-t pt-4 text-center">
                    <Stat label="Up" value={formatPercent(UP)} dot="bg-success" />
                    <Stat label="Degraded" value={formatPercent(DEGRADED)} dot="bg-warning" className="text-warning" />
                    <Stat label="Down" value={formatPercent(DOWN)} dot="bg-destructive" className="text-destructive" />
                </dl>

                <ul className="flex flex-col gap-2 border-t pt-4 text-sm">
                    {SERVICES.map((service) => (
                        <li key={service.name} className="flex items-center gap-2">
                            <span className="size-2 rounded-full bg-success" aria-hidden />
                            <span className="font-medium">{service.name}</span>
                            <span className="ml-auto text-muted-foreground tabular-nums">
                                {formatPercent(100 - (downtime(Object.values(service.outages)) * 100) / (DAYS * DAY_SECONDS))}
                            </span>
                        </li>
                    ))}
                </ul>
            </CardContent>
        </Card>
    );
}

function Stat({ label, value, dot, className }: { label: string; value: string; dot: string; className?: string }) {
    return (
        // Reversed so the term comes first in the markup but the number shows on top
        <div className="flex flex-col-reverse gap-1">
            <dt className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                <span className={cn('size-2 rounded-full', dot)} aria-hidden />
                {label}
            </dt>
            <dd className={cn('font-semibold tabular-nums', className)}>{value}</dd>
        </div>
    );
}
