import { useEffect, useState } from 'react';
import { CircleCheckIcon, CircleXIcon, ClockIcon, PauseIcon } from 'lucide-react';

import * as statsApi from '@/api/user/stats';
import type { Monitor, MonitorCheck, StatsWindow } from '@/types/models';
import { RelativeTime } from '@/components/user/RelativeTime';
import { formatInterval, formatMs, formatPercent } from '@/lib/format';
import { StatTile, TILE_GRID } from '@/features/user/performance/components/StatTile';

interface MonitorNowTilesProps {
    monitor: Monitor;
    latestCheck: MonitorCheck | undefined;
}

export function MonitorNowTiles({ monitor, latestCheck }: MonitorNowTilesProps) {
    return (
        <div className={TILE_GRID}>
            <StatusNow monitor={monitor} />
            <StatTile
                label="Last check"
                value={<RelativeTime value={monitor.last_checked_at} fallback="Never" />}
                footer={<LatestCheckSummary check={latestCheck} />}
            />
            <StatTile
                label="Next check"
                value={monitor.is_active ? <RelativeTime value={monitor.next_check_at} overdueLabel="Due now" /> : 'Paused'}
                footer={<span>Every {formatInterval(monitor.interval_seconds)}</span>}
            />
            <UptimeWindows monitor={monitor} />
        </div>
    );
}

function StatusNow({ monitor }: { monitor: Monitor }) {
    const { status, is_active: active, consecutive_failures: failures } = monitor;

    const [icon, label, note] = !active
        ? [<PauseIcon className="size-6 text-muted-foreground" />, 'Paused', 'Not being checked']
        : status === 'down'
          ? [<CircleXIcon className="size-6 text-red-500" />, 'Down', `${failures} failed ${failures === 1 ? 'check' : 'checks'} in a row`]
          : status === 'up'
            ? [<CircleCheckIcon className="size-6 text-green-600 dark:text-green-500" />, 'Up', 'Responding as expected']
            : [<ClockIcon className="size-6 text-muted-foreground" />, 'Waiting', 'Waiting for the first check'];

    return (
        <StatTile
            label="Status right now"
            value={
                <span className="inline-flex items-center gap-2">
                    {icon}
                    {label}
                </span>
            }
            footer={<span className="font-medium text-foreground">{note}</span>}
        />
    );
}

function LatestCheckSummary({ check }: { check: MonitorCheck | undefined }) {
    if (!check) return <span>No checks yet</span>;

    if (check.is_up) {
        return (
            <span className="font-medium text-foreground">
                HTTP {check.http_status_code} · {formatMs(check.response_time_ms)}
            </span>
        );
    }

    return (
        <span className="font-medium text-destructive" title={check.error_message ?? undefined}>
            {check.error_type_label ?? 'Failed'}
            {check.http_status_code !== null && ` · HTTP ${check.http_status_code}`}
        </span>
    );
}

/** Uptime for every window the plan keeps, from /stats. Refetched when the status changes. */
function UptimeWindows({ monitor }: { monitor: Monitor }) {
    const [windows, setWindows] = useState<StatsWindow[] | null>(null);
    const { id, status } = monitor;

    useEffect(() => {
        let cancelled = false;

        statsApi.fetchMonitorStats(id).then(
            (result) => !cancelled && setWindows(result),
            () => {
                // The tile just shows dashes; the performance section reports errors
            },
        );

        return () => {
            cancelled = true;
        };
    }, [id, status]);

    const [first, ...rest] = windows ?? [];
    const label = (days: number) => (days === 1 ? '24h' : `${days}d`);

    return (
        <StatTile
            label="Uptime, last 24 hours"
            value={formatPercent(first?.uptime_percent ?? null)}
            footer={
                rest.length > 0 && (
                    <span className="tabular-nums">
                        {rest.map((window) => `${label(window.days)} ${formatPercent(window.uptime_percent)}`).join(' · ')}
                    </span>
                )
            }
        />
    );
}
