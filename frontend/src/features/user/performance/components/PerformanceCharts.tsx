import { useId, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { cn } from 'cn';

import type { PerformanceBucket } from '@/types/models';
import { formatMs, formatPercent } from '@/lib/format';
import { SegmentedControl } from '@/components/site/SegmentedControl';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

// Response time: the lime chart colour, a step per theme, at least 3:1 against both card surfaces.
// Failed checks: the critical status colour. Each chart has its own title, so colour never names a series alone.
const chartConfig = {
    response: { label: 'Average response time', color: 'var(--chart-1)' },
    failed: { label: 'Failed checks', color: 'var(--destructive)' },
} satisfies ChartConfig;

const VIEWS = [
    { value: 'chart', label: 'Chart' },
    { value: 'table', label: 'Table' },
] as const;

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
// Both charts reserve the same y-axis width, so their plots line up
const Y_AXIS_WIDTH = 48;

interface PerformanceChartsProps {
    series: PerformanceBucket[];
    className?: string;
}

/**
 * Two charts on one time axis instead of one chart with two y-axes:
 * milliseconds and counts don't share a scale.
 */
export function PerformanceCharts({ series, className }: PerformanceChartsProps) {
    const [view, setView] = useState<'chart' | 'table'>('chart');
    const fillId = useId();
    const bucketMs = series.length > 1 ? Date.parse(series[1].from) - Date.parse(series[0].from) : HOUR_MS;
    const hasChecks = series.some((bucket) => bucket.checks_total > 0);

    return (
        <Card className={className}>
            <CardHeader>
                <CardTitle>Checks over time</CardTitle>
                <CardDescription>Per {describeBucket(bucketMs)}. Gaps mean no checks ran.</CardDescription>
                <CardAction>
                    <SegmentedControl label="Show as" options={VIEWS} value={view} onChange={setView} />
                </CardAction>
            </CardHeader>
            <CardContent>
                {!hasChecks ? (
                    <p className="py-10 text-center text-sm text-muted-foreground">No checks in this period yet.</p>
                ) : view === 'table' ? (
                    <BucketTable series={series} bucketMs={bucketMs} />
                ) : (
                    <div className="flex flex-col gap-2">
                        <ChartLabel swatch="bg-chart-1">Average response time, ms</ChartLabel>
                        <ChartContainer config={chartConfig} className="aspect-auto h-44 w-full">
                            <AreaChart data={series} syncId="performance" margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                                <defs>
                                    <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="var(--color-response)" stopOpacity={0.35} />
                                        <stop offset="100%" stopColor="var(--color-response)" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid vertical={false} />
                                {/* band scale: points sit in the middle of each bucket, above the columns below */}
                                <XAxis dataKey="from" scale="band" hide />
                                <YAxis
                                    width={Y_AXIS_WIDTH}
                                    tickLine={false}
                                    axisLine={false}
                                    allowDecimals={false}
                                    className="tabular-nums"
                                    tickFormatter={(value: number) => value.toLocaleString()}
                                />
                                <ChartTooltip
                                    cursor={{ stroke: 'var(--muted-foreground)', strokeWidth: 1 }}
                                    content={<BucketTooltip bucketMs={bucketMs} />}
                                />
                                <Area
                                    dataKey="avg_response_ms"
                                    type="linear"
                                    stroke="var(--color-response)"
                                    strokeWidth={2}
                                    fill={`url(#${fillId})`}
                                    fillOpacity={1}
                                    dot={(props: { cx?: number; cy?: number; index?: number }) => (
                                        <IsolatedDot key={`dot-${props.index}`} {...props} series={series} />
                                    )}
                                    activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--card)' }}
                                    isAnimationActive={false}
                                />
                            </AreaChart>
                        </ChartContainer>

                        <ChartLabel swatch="bg-destructive" className="mt-2">
                            Failed checks
                        </ChartLabel>
                        <ChartContainer config={chartConfig} className="aspect-auto h-28 w-full">
                            <BarChart data={series} syncId="performance" margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                                <CartesianGrid vertical={false} />
                                <XAxis
                                    dataKey="from"
                                    tickLine={false}
                                    axisLine={false}
                                    minTickGap={32}
                                    className="tabular-nums"
                                    tickFormatter={(value: string) => formatTick(value, bucketMs)}
                                />
                                <YAxis
                                    width={Y_AXIS_WIDTH}
                                    tickLine={false}
                                    axisLine={false}
                                    allowDecimals={false}
                                    className="tabular-nums"
                                    domain={[0, (max: number) => Math.max(1, max)]}
                                />
                                {/* Hovering here shows the readout above, through syncId */}
                                <ChartTooltip cursor={{ fill: 'var(--muted)' }} content={() => null} />
                                <Bar
                                    dataKey="checks_failed"
                                    fill="var(--color-failed)"
                                    radius={[4, 4, 0, 0]}
                                    maxBarSize={24}
                                    isAnimationActive={false}
                                />
                            </BarChart>
                        </ChartContainer>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

/** Chart title with a short line key in the series colour (same values as chartConfig) */
function ChartLabel({ swatch, className, children }: { swatch: string; className?: string; children: React.ReactNode }) {
    return (
        <p className={cn('flex items-center gap-2 text-sm font-medium', className)}>
            <span className={cn('h-0.5 w-3 rounded-full', swatch)} />
            {children}
        </p>
    );
}

/** A bucket with data between two empty ones has no line to sit on: draw it as a dot instead */
function IsolatedDot({ cx, cy, index, series }: { cx?: number; cy?: number; index?: number; series: PerformanceBucket[] }) {
    const hasValue = (i: number) => series[i] !== undefined && series[i].avg_response_ms !== null;

    if (index === undefined || cx === undefined || cy === undefined || !hasValue(index) || hasValue(index - 1) || hasValue(index + 1)) {
        return <g />;
    }

    return <circle cx={cx} cy={cy} r={4} fill="var(--color-response)" stroke="var(--card)" strokeWidth={2} />;
}

interface BucketTooltipProps {
    active?: boolean;
    payload?: ReadonlyArray<{ payload?: PerformanceBucket }>;
    bucketMs: number;
}

function BucketTooltip({ active, payload, bucketMs }: BucketTooltipProps) {
    const bucket = payload?.[0]?.payload;
    if (!active || !bucket) return null;

    return (
        <div className="grid min-w-48 gap-1.5 rounded-lg border bg-background px-2.5 py-1.5 text-xs shadow-xl">
            <p className="font-medium">{formatBucket(bucket.from, bucketMs)}</p>
            {bucket.checks_total === 0 ? (
                <p className="text-muted-foreground">No checks</p>
            ) : (
                <div className="grid gap-1">
                    <TooltipRow color="var(--color-response)" value={formatMs(bucket.avg_response_ms)} label="average response" />
                    <TooltipRow
                        color="var(--color-failed)"
                        value={bucket.checks_failed.toLocaleString()}
                        label={bucket.checks_failed === 1 ? 'failed check' : 'failed checks'}
                    />
                    <TooltipRow value={formatPercent(bucket.uptime_percent)} label={`uptime of ${bucket.checks_total.toLocaleString()} checks`} />
                </div>
            )}
        </div>
    );
}

function TooltipRow({ color, value, label }: { color?: string; value: string; label: string }) {
    return (
        <div className="flex items-center gap-2">
            <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ backgroundColor: color ?? 'transparent' }} />
            <span className="font-medium text-foreground tabular-nums">{value}</span>
            <span className="text-muted-foreground">{label}</span>
        </div>
    );
}

function BucketTable({ series, bucketMs }: { series: PerformanceBucket[]; bucketMs: number }) {
    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Period</TableHead>
                    <TableHead className="text-right">Checks</TableHead>
                    <TableHead className="text-right">Failed</TableHead>
                    <TableHead className="text-right">Uptime</TableHead>
                    <TableHead className="text-right">Avg response</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody className="tabular-nums">
                {series.map((bucket) => (
                    <TableRow key={bucket.from}>
                        <TableCell>{formatBucket(bucket.from, bucketMs)}</TableCell>
                        <TableCell className="text-right">{bucket.checks_total.toLocaleString()}</TableCell>
                        <TableCell className="text-right">{bucket.checks_failed.toLocaleString()}</TableCell>
                        <TableCell className="text-right">{formatPercent(bucket.uptime_percent)}</TableCell>
                        <TableCell className="text-right">{formatMs(bucket.avg_response_ms)}</TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
}

function describeBucket(bucketMs: number): string {
    if (bucketMs === HOUR_MS) return 'hour';
    if (bucketMs === DAY_MS) return 'day';
    return bucketMs < DAY_MS ? `${bucketMs / HOUR_MS} hours` : `${bucketMs / DAY_MS} days`;
}

function formatTick(iso: string, bucketMs: number): string {
    const date = new Date(iso);

    if (bucketMs >= DAY_MS) return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    if (bucketMs >= 3 * HOUR_MS) return date.toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

/** "19 Dec, 14:00 – 15:00" or "14 Dec – 17 Dec" */
function formatBucket(iso: string, bucketMs: number): string {
    const start = new Date(iso);
    const end = new Date(start.getTime() + bucketMs);

    if (bucketMs >= DAY_MS) {
        const day = { day: 'numeric', month: 'short' } as const;
        return `${start.toLocaleDateString(undefined, day)} – ${end.toLocaleDateString(undefined, day)}`;
    }

    const time = { hour: '2-digit', minute: '2-digit' } as const;
    return `${start.toLocaleString(undefined, { day: 'numeric', month: 'short', ...time })} – ${end.toLocaleTimeString(undefined, time)}`;
}
