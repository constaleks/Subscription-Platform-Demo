import { useId, useState } from 'react';
import { cn } from 'cn';

import { usePerformance } from '../usePerformance';
import { IncidentList } from './IncidentList';
import { MonitorUptimeList } from './MonitorUptimeList';
import { PerformanceCharts } from './PerformanceCharts';
import { PerformanceTiles } from './PerformanceTiles';
import { RangeButtons } from './RangeButtons';

interface PerformanceSectionProps {
    /** One monitor (detail page) or all of them (dashboard) */
    monitorId?: number;
}

/** Everything below the range buttons follows the selected range, so the numbers always agree. */
export function PerformanceSection({ monitorId }: PerformanceSectionProps) {
    const headingId = useId();
    const [days, setDays] = useState(1);
    const { stats, incidents, error, isLoading, isStale } = usePerformance(days, monitorId);
    const breakdown = monitorId === undefined ? stats?.monitors : undefined;

    return (
        <section aria-labelledby={headingId} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id={headingId} className="text-base font-semibold">
                    Performance
                </h2>
                {stats && <RangeButtons options={stats.available_days} value={days} onChange={setDays} />}
            </div>

            {isLoading ? (
                <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">Loading stats...</div>
            ) : !stats || !incidents ? (
                <div className="rounded-lg border p-6 text-center text-sm text-red-500">{error}</div>
            ) : (
                <div className={cn('flex flex-col gap-4 transition-opacity', isStale && 'opacity-60')} aria-busy={isStale}>
                    {/* A failed refresh keeps the last numbers on screen */}
                    {error && <p className="text-sm text-red-500">Couldn't refresh the stats: {error}</p>}
                    <PerformanceTiles stats={stats} />
                    <div className={cn('grid grid-cols-1 gap-4', breakdown && '@5xl/main:grid-cols-3')}>
                        <PerformanceCharts series={stats.series} className={breakdown && '@5xl/main:col-span-2'} />
                        {breakdown && <MonitorUptimeList monitors={breakdown} days={stats.days} />}
                    </div>
                    <IncidentList page={incidents} days={stats.days} showMonitor={monitorId === undefined} />
                </div>
            )}
        </section>
    );
}
