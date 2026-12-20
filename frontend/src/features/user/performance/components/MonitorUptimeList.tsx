import { useState } from 'react';
import { Link } from 'react-router-dom';

import type { MonitorPerformance } from '@/types/models';
import { formatMs, formatPercent, formatPeriod } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const VISIBLE = 6;

/** Lowest uptime first; monitors without checks in the period go last */
function byUptime(a: MonitorPerformance, b: MonitorPerformance): number {
    if (a.uptime_percent === null) return b.uptime_percent === null ? a.name.localeCompare(b.name) : 1;
    if (b.uptime_percent === null) return -1;
    return a.uptime_percent - b.uptime_percent || a.name.localeCompare(b.name);
}

export function MonitorUptimeList({ monitors, days }: { monitors: MonitorPerformance[]; days: number }) {
    const [showAll, setShowAll] = useState(false);
    const sorted = [...monitors].sort(byUptime);
    const shown = showAll ? sorted : sorted.slice(0, VISIBLE);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Uptime by monitor</CardTitle>
                <CardDescription>Last {formatPeriod(days)}, lowest first</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                <ul className="flex flex-col gap-3">
                    {shown.map((monitor) => (
                        <li key={monitor.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm">
                            <Link to={`/view/${monitor.id}`} className="truncate font-medium hover:underline">
                                {monitor.name}
                            </Link>
                            <span className="text-right tabular-nums">{formatPercent(monitor.uptime_percent)}</span>
                            {/* Same hue for track and fill: blue on light blue */}
                            <div
                                role="meter"
                                aria-label={`${monitor.name} uptime`}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={monitor.uptime_percent ?? undefined}
                                aria-valuetext={monitor.uptime_percent === null ? 'No checks' : formatPercent(monitor.uptime_percent)}
                                className="col-span-2 h-2 overflow-hidden rounded-full bg-[#cce3fd] dark:bg-[#338ced]/25">
                                <div
                                    className="h-full rounded-full bg-[#257de0] dark:bg-[#338ced]"
                                    style={{ width: `${monitor.uptime_percent ?? 0}%` }}
                                />
                            </div>
                            <span className="col-span-2 text-xs text-muted-foreground">
                                {monitor.checks_total === 0
                                    ? 'No checks in this period'
                                    : `${formatMs(monitor.avg_response_ms)} average · ${monitor.checks_total.toLocaleString()} checks`}
                            </span>
                        </li>
                    ))}
                </ul>
                {sorted.length > VISIBLE && (
                    <Button variant="ghost" size="sm" className="cursor-pointer self-start" onClick={() => setShowAll((value) => !value)}>
                        {showAll ? 'Show fewer' : `Show all ${sorted.length}`}
                    </Button>
                )}
            </CardContent>
        </Card>
    );
}
