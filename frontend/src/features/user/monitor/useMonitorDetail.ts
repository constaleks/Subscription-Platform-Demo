import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import * as monitorApi from '@/api/user/monitor';
import * as statsApi from '@/api/user/stats';
import { useAuthStore } from '@/features/user/auth/authStore';
import { useMonitorChannel } from '@/features/user/monitor/useMonitorChannel';
import { extractErrorMessage } from '@/features/user/monitor/useMonitors';
import type { Monitor, MonitorCheck } from '@/types/models';

/** One monitor with its recent checks, both kept live through Reverb. */
export function useMonitorDetail(id: number) {
    const fetchCurrentUser = useAuthStore((s) => s.fetchCurrentUser);

    const [monitor, setMonitor] = useState<Monitor | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [checks, setChecks] = useState<MonitorCheck[]>([]);
    const [nextCursor, setNextCursor] = useState<string | null>(null);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [isBusy, setIsBusy] = useState(false);

    useEffect(() => {
        let cancelled = false;

        Promise.all([monitorApi.fetchMonitor(id), statsApi.fetchMonitorChecks(id)]).then(
            ([monitor, page]) => {
                if (cancelled) return;
                setMonitor(monitor);
                setChecks(page.checks);
                setNextCursor(page.nextCursor);
            },
            (err) => {
                if (cancelled) return;
                setError(
                    isAxiosError(err) && err.response?.status === 404
                        ? 'This monitor does not exist or was deleted.'
                        : extractErrorMessage(err),
                );
            },
        );

        return () => {
            cancelled = true;
        };
    }, [id]);

    useMonitorChannel(({ monitor: updated, check }) => {
        if (updated.id !== id) return;
        setMonitor(updated);
        setChecks((list) => (list.some((c) => c.id === check.id) ? list : [check, ...list]));
    });

    const loadMore = async (): Promise<void> => {
        if (!nextCursor) return;
        setIsLoadingMore(true);
        try {
            const page = await statsApi.fetchMonitorChecks(id, nextCursor);
            setChecks((list) => [...list, ...page.checks.filter((check) => !list.some((c) => c.id === check.id))]);
            setNextCursor(page.nextCursor);
        } catch (err) {
            throw new Error(extractErrorMessage(err), { cause: err });
        } finally {
            setIsLoadingMore(false);
        }
    };

    const run = async (request: () => Promise<void>): Promise<void> => {
        setIsBusy(true);
        try {
            await request();
        } catch (err) {
            throw new Error(extractErrorMessage(err), { cause: err });
        } finally {
            setIsBusy(false);
        }
    };

    return {
        monitor,
        error,
        isLoading: monitor === null && error === null,
        checks,
        hasMoreChecks: nextCursor !== null,
        isLoadingMore,
        isBusy,
        loadMore,
        pause: () => run(async () => setMonitor(await monitorApi.pauseMonitor(id))),
        resume: () => run(async () => setMonitor(await monitorApi.resumeMonitor(id))),
        remove: () =>
            run(async () => {
                await monitorApi.deleteMonitor(id);
                await fetchCurrentUser();
            }),
    };
}
