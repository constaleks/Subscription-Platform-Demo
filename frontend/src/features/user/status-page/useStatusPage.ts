import type { Monitor, OwnStatusPage } from '@/types/models';

import { useEffect, useState } from 'react';
import * as statusPageApi from '@/api/user/statusPage';
import { fetchMonitors } from '@/api/user/monitor';
import { extractErrorMessage } from '@/features/user/monitor/useMonitors';
import { useAuthStore } from '@/features/user/auth/authStore';

export function useStatusPage() {
    const setUser = useAuthStore((s) => s.setUser);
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

    const syncUser = (saved: OwnStatusPage | null): void => {
        const user = useAuthStore.getState().user;
        if (user) setUser({ ...user, status_page: saved && { slug: saved.slug, is_published: saved.is_published } });
    };

    const save = async (payload: statusPageApi.SaveStatusPagePayload): Promise<void> => {
        const saved = await (page ? statusPageApi.updateStatusPage(payload) : statusPageApi.createStatusPage(payload));
        setPage(saved);
        syncUser(saved);
    };

    const remove = async (): Promise<void> => {
        await statusPageApi.deleteStatusPage();
        setPage(null);
        syncUser(null);
    };

    return { page, monitors, isLoading, error, save, remove };
}
