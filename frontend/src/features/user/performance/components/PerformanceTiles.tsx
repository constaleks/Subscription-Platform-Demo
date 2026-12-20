import type { PerformanceStats } from '@/types/models';
import { formatDuration, formatMs, formatPercent, formatPeriod } from '@/lib/format';
import { compare } from '../delta';
import { StatTile, TILE_GRID } from './StatTile';

export function PerformanceTiles({ stats }: { stats: PerformanceStats }) {
    const { current, previous, days } = stats;
    const period = formatPeriod(days);
    const context = `compared with the previous ${period}`;
    // Uptime and response time need checks on both sides; incidents and downtime can compare with zero
    const previousChecks = previous && previous.checks_total > 0 ? previous : null;

    const versus = (text: string | null) => (text === null ? `Last ${period}` : `vs ${text} the previous ${period}`);

    return (
        <div className={TILE_GRID}>
            <StatTile
                label="Uptime"
                value={formatPercent(current.uptime_percent)}
                delta={compare(current.uptime_percent, previousChecks?.uptime_percent, {
                    higherIsBetter: true,
                    format: (value) => `${value.toFixed(2)}%`,
                    context,
                })}
                footer={
                    <>
                        <span className="font-medium text-foreground">
                            {current.checks_total.toLocaleString()} checks, {current.checks_failed.toLocaleString()} failed
                        </span>
                        <span>{versus(previousChecks ? formatPercent(previousChecks.uptime_percent) : null)}</span>
                    </>
                }
            />
            <StatTile
                label="Average response time"
                value={formatMs(current.avg_response_ms)}
                delta={compare(current.avg_response_ms, previousChecks?.avg_response_ms, {
                    higherIsBetter: false,
                    format: (value) => formatMs(Math.round(value)),
                    context,
                })}
                footer={
                    <>
                        <span className="font-medium text-foreground">Checks that got a response</span>
                        <span>{versus(previousChecks ? formatMs(previousChecks.avg_response_ms) : null)}</span>
                    </>
                }
            />
            <StatTile
                label="Incidents"
                value={current.incidents.toLocaleString()}
                delta={compare(current.incidents, previous?.incidents, {
                    higherIsBetter: false,
                    format: (value) => value.toLocaleString(),
                    context,
                })}
                footer={
                    <>
                        <span className="font-medium text-foreground">Outages, including ongoing ones</span>
                        <span>{versus(previous ? previous.incidents.toLocaleString() : null)}</span>
                    </>
                }
            />
            <StatTile
                label="Downtime"
                value={formatDuration(current.downtime_seconds)}
                delta={compare(current.downtime_seconds, previous?.downtime_seconds, {
                    higherIsBetter: false,
                    format: formatDuration,
                    context,
                })}
                footer={
                    <>
                        <span className="font-medium text-foreground">Total time spent down</span>
                        <span>{versus(previous ? formatDuration(previous.downtime_seconds) : null)}</span>
                    </>
                }
            />
        </div>
    );
}
