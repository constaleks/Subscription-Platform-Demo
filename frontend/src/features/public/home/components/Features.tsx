import type { StatusBarLevel } from '@/types/models';

import { useId, type ReactNode } from 'react';
import {
    ActivityIcon,
    BellRingIcon,
    ChartLineIcon,
    CircleCheckIcon,
    GlobeIcon,
    HistoryIcon,
    RadarIcon,
    type LucideIcon,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BAR_LEVELS } from '@/features/public/status-page/levels';
import { SectionHeading } from './SectionHeading';

// Example data for the two illustrated cards
const RESPONSE_MS = [
    46, 44, 48, 45, 132, 47, 44, 43, 49, 45, 168, 52, 46, 44, 45, 98, 47, 43, 46, 44, 49, 214, 51, 46, 44, 47, 45, 121, 48, 45, 44, 46,
];
const AVG_MS = Math.round(RESPONSE_MS.reduce((sum, ms) => sum + ms, 0) / RESPONSE_MS.length);
const CHART_W = 300;
const CHART_H = 80;
const PEAK = Math.max(...RESPONSE_MS);
const LINE = RESPONSE_MS.map((ms, i) => {
    const x = (i / (RESPONSE_MS.length - 1)) * CHART_W;
    const y = CHART_H - (ms / PEAK) * (CHART_H - 4);
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
}).join(' ');
const AREA = `${LINE} L${CHART_W} ${CHART_H} L0 ${CHART_H} Z`;

const PREVIEW_BARS = 45;
const PREVIEW_ROWS: Array<{ name: string; uptime: string; outages: Partial<Record<number, StatusBarLevel>> }> = [
    { name: 'Website', uptime: '99.98%', outages: { 17: 'minor' } },
    { name: 'API', uptime: '99.91%', outages: { 8: 'minor', 38: 'major' } },
];

export function Features() {
    return (
        <section id="features" className="scroll-mt-14">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-20 sm:pt-24">
                <SectionHeading
                    eyebrow="Features"
                    title="Everything you need to watch your sites"
                    text="Add a URL, pick how often to check it, and we'll tell you when something breaks."
                />
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <FeatureCard
                        className="md:col-span-2"
                        icon={ChartLineIcon}
                        title="Response times"
                        text="Charts for every monitor and for your whole account.">
                        <ResponseTimeChart />
                    </FeatureCard>
                    <FeatureCard
                        icon={RadarIcon}
                        title="HTTP checks"
                        text="GET or HEAD requests with an expected status code, custom headers and a timeout."
                    />
                    <FeatureCard
                        icon={BellRingIcon}
                        title="Downtime alerts"
                        text="An email when a site goes down, and another one when it recovers."
                    />
                    <FeatureCard
                        icon={ActivityIcon}
                        title="Live dashboard"
                        text="Statuses and checks update in real time, no reload needed."
                    />
                    <FeatureCard
                        icon={HistoryIcon}
                        title="Incident history"
                        text="Every outage with its start, duration and cause, up to 90 days back."
                    />
                    <FeatureCard
                        className="md:col-span-2"
                        icon={GlobeIcon}
                        title="Public status page"
                        text="Share uptime bars and recent incidents with your users.">
                        <StatusPagePreview />
                    </FeatureCard>
                </div>
            </div>
        </section>
    );
}

interface FeatureCardProps {
    icon: LucideIcon;
    title: string;
    text: string;
    className?: string;
    children?: ReactNode;
}

function FeatureCard({ icon: Icon, title, text, className, children }: FeatureCardProps) {
    return (
        <Card className={cn('transition duration-200 hover:ring-primary/40 motion-safe:hover:-translate-y-0.5', className)}>
            <CardHeader>
                <span className="mb-2 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-success ring-1 ring-primary/20">
                    <Icon className="size-5" aria-hidden />
                </span>
                <CardTitle>
                    <h3>{title}</h3>
                </CardTitle>
                <CardDescription>{text}</CardDescription>
            </CardHeader>
            {children && <CardContent className="mt-auto">{children}</CardContent>}
        </Card>
    );
}

function ResponseTimeChart() {
    const fillId = useId();

    return (
        <div className="rounded-lg bg-muted/50 p-3 ring-1 ring-foreground/5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Response time · example</span>
                <span className="font-medium text-foreground tabular-nums">avg {AVG_MS} ms</span>
            </div>
            <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} preserveAspectRatio="none" className="mt-3 h-24 w-full text-chart-1" aria-hidden>
                <defs>
                    <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="currentColor" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
                    </linearGradient>
                </defs>
                <path d={AREA} fill={`url(#${fillId})`} />
                <path
                    d={LINE}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>
        </div>
    );
}

function StatusPagePreview() {
    return (
        <div className="flex flex-col gap-3 rounded-lg bg-muted/50 p-3 ring-1 ring-foreground/5">
            <div className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-medium">
                    <CircleCheckIcon className="size-3.5 text-success" aria-hidden />
                    All systems operational
                </span>
                <span className="text-muted-foreground">example</span>
            </div>
            {PREVIEW_ROWS.map(({ name, uptime, outages }) => (
                <div key={name} className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-xs text-muted-foreground">
                        <span>{name}</span>
                        <span className="tabular-nums">{uptime}</span>
                    </div>
                    <div className="flex h-6 gap-0.5" aria-hidden>
                        {Array.from({ length: PREVIEW_BARS }, (_, i) => (
                            <span key={i} className={cn('min-w-0 flex-1 rounded-xs', BAR_LEVELS[outages[i] ?? 'operational'].className)} />
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}
