import type { Monitor, OwnStatusPage } from '@/types/models';

import { useEffect, useState } from 'react';
import * as statusPageApi from '@/api/user/statusPage';
import { fetchMonitors } from '@/api/user/monitor';
import { extractErrorMessage } from '@/features/user/monitor/useMonitors';

export function useStatusPage() {
    const [page, setPage] = useState<OwnStatusPage | null>(null);
    const [monitors, setMonitors] = useState<Monitor[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        Promise.all([statusPageApi.fetchStatusPage(), fetchMonitors()]).then(
            ([page, monitors]) => {
                if (cancelled) return;
                setPage(page);
                setMonitors(monitors);
                setIsLoading(false);
            },
            (err) => {
                if (cancelled) return;
                setError(extractErrorMessage(err));
                setIsLoading(false);
            },
        );

        return () => {
            cancelled = true;
        };
    }, []);

    const save = async (payload: statusPageApi.SaveStatusPagePayload): Promise<void> => {
        setPage(await (page ? statusPageApi.updateStatusPage(payload) : statusPageApi.createStatusPage(payload)));
    };

    const remove = async (): Promise<void> => {
        await statusPageApi.deleteStatusPage();
        setPage(null);
    };

    return { page, monitors, isLoading, error, save, remove };
}
