import type { PublicMonitor, StatusBar, StatusBarLevel } from '@/types/models';

import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MonitorRow } from '@/features/public/status-page/components/MonitorRow';
import { OVERALL_STATUSES } from '@/features/public/status-page/levels';

const DAYS = 30;
const DAY_MS = 86_400_000;

// Made-up history as an example
const SAMPLE_DAYS: Record<StatusBarLevel, Pick<StatusBar, 'uptime_percent' | 'downtime_seconds'>> = {
    operational: { uptime_percent: 100, downtime_seconds: 0 },
    minor: { uptime_percent: 99.65, downtime_seconds: 300 },
    major: { uptime_percent: 97.91, downtime_seconds: 1800 },
    no_data: { uptime_percent: null, downtime_seconds: 0 },
};

const firstDay = Math.floor(Date.now() / DAY_MS) * DAY_MS - (DAYS - 1) * DAY_MS;

function exampleMonitor(name: string, outages: Record<number, StatusBarLevel>): PublicMonitor {
    const bars = Array.from({ length: DAYS }, (_, day) => {
        const level = outages[day] ?? 'operational';
        return { from: new Date(firstDay + day * DAY_MS).toISOString(), level, ...SAMPLE_DAYS[level] };
    });
    const uptime = bars.reduce((sum, bar) => sum + (bar.uptime_percent ?? 100), 0) / DAYS;

    return { name, status: 'up', uptime_percent: Math.floor(uptime * 100) / 100, bars };
}

const MONITORS = [
    exampleMonitor('Website', { 12: 'minor' }),
    exampleMonitor('API', { 4: 'minor', 21: 'major' }),
    exampleMonitor('Checkout', {}),
];

export function ExampleStatusCard() {
    const overall = OVERALL_STATUSES.operational;
    const Icon = overall.icon;

    return (
        <Card className="w-full">
            <CardHeader>
                <CardTitle>Acme status</CardTitle>
                <CardDescription className="flex items-center gap-1.5">
                    <Icon className={cn('size-4', overall.className)} aria-hidden />
                    {overall.label}
                </CardDescription>
                <CardAction>
                    <Badge variant="outline">Example</Badge>
                </CardAction>
            </CardHeader>
            <CardContent>
                <ul className="divide-y">
                    {MONITORS.map((monitor) => (
                        <MonitorRow key={monitor.name} monitor={monitor} bucket="day" />
                    ))}
                </ul>
            </CardContent>
        </Card>
    );
}
