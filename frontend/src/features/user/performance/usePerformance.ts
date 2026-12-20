import { useEffect, useRef, useState } from 'react';
import * as statsApi from '@/api/user/stats';
import type { IncidentPage } from '@/api/user/stats';
import { extractErrorMessage } from '@/features/user/monitor/useMonitors';
import { useMonitorChannel } from '@/features/user/monitor/useMonitorChannel';
import type { PerformanceStats } from '@/types/models';

const REFRESH_MS = 60_000;
const TRANSITION_DEBOUNCE_MS = 2_000;
export const INCIDENTS_SHOWN = 10;

interface Loaded {
    stats: PerformanceStats;
    incidents: IncidentPage;
}

/**
 * Stats and incidents for the selected range: all the user's monitors, or one when monitorId is set.
 * Refetched every minute while the tab is visible, and shortly after a monitor goes down or recovers.
 */
export function usePerformance(days: number, monitorId?: number) {
    const [loaded, setLoaded] = useState<Loaded | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [version, setVersion] = useState(0);
    const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);

    useEffect(() => {
        let cancelled = false;
        const stats = monitorId === undefined ? statsApi.fetchDashboard(days) : statsApi.fetchMonitorPerformance(monitorId, days);

        Promise.all([stats, statsApi.fetchIncidents(days, INCIDENTS_SHOWN, monitorId)]).then(
            ([stats, incidents]) => {
                if (cancelled) return;
                setLoaded({ stats, incidents });
                setError(null);
            },
            (err) => {
                if (!cancelled) setError(extractErrorMessage(err));
            },
        );

        return () => {
            cancelled = true;
        };
    }, [days, monitorId, version]);

    useEffect(() => {
        const timer = setInterval(() => {
            if (document.visibilityState === 'visible') setVersion((v) => v + 1);
        }, REFRESH_MS);

        return () => {
            clearInterval(timer);
            clearTimeout(debounce.current);
        };
    }, []);

    useMonitorChannel(({ monitor, previous_status }) => {
        if (monitor.status === previous_status) return;
        if (monitorId !== undefined && monitor.id !== monitorId) return;

        clearTimeout(debounce.current);
        debounce.current = setTimeout(() => setVersion((v) => v + 1), TRANSITION_DEBOUNCE_MS);
    });

    return {
        stats: loaded?.stats ?? null,
        incidents: loaded?.incidents ?? null,
        error,
        isLoading: loaded === null && error === null,
        isStale: loaded !== null && loaded.stats.days !== days,
    };
}
