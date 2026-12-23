import { useId, useState } from 'react';
import { cn } from 'cn';

import { SegmentedControl } from '@/components/site/SegmentedControl';
import { ErrorPanel, LoadingPanel } from '@/components/user/StatePanel';
import { usePerformance } from '../usePerformance';
import { IncidentList } from './IncidentList';
import { MonitorUptimeList } from './MonitorUptimeList';
import { PerformanceCharts } from './PerformanceCharts';
import { PerformanceTiles } from './PerformanceTiles';

interface PerformanceSectionProps {
    /** One monitor (detail page) or all of them (dashboard) */
    monitorId?: number;
}

/** Everything below the range control follows the selected range, so the numbers always agree. */
export function PerformanceSection({ monitorId }: PerformanceSectionProps) {
    const headingId = useId();
    const [days, setDays] = useState(1);
    const { stats, incidents, error, isLoading, isStale } = usePerformance(days, monitorId);
    const breakdown = monitorId === undefined ? stats?.monitors : undefined;

    return (
        <section aria-labelledby={headingId} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id={headingId} className="text-lg font-semibold tracking-tight">
                    Performance
                </h2>
                {stats && (
                    <SegmentedControl
                        label="Time range"
                        options={stats.available_days.map((value) => ({ value, label: value === 1 ? '24h' : `${value}d` }))}
                        value={days}
                        onChange={setDays}
                    />
                )}
            </div>

            {isLoading ? (
                <LoadingPanel>Loading stats...</LoadingPanel>
            ) : !stats || !incidents ? (
                <ErrorPanel>{error}</ErrorPanel>
            ) : (
                <div className={cn('flex flex-col gap-4 transition-opacity', isStale && 'opacity-60')} aria-busy={isStale}>
                    {/* A failed refresh keeps the last numbers on screen */}
                    {error && <p className="text-sm text-destructive">Couldn't refresh the stats: {error}</p>}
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
