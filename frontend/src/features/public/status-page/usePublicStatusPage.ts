import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { fetchPublicStatusPage } from '@/api/public/statusPage';
import { useAuthStore } from '@/features/user/auth/authStore';
import type { PublicStatusPage } from '@/types/models';

// The server caches the page for 30-60s, so polling faster would not show anything newer
const POLL_MS = 60000;

export type PublicPageState = 'loading' | 'ready' | 'not_found' | 'error';

export function usePublicStatusPage(slug: string) {
    const [page, setPage] = useState<PublicStatusPage | null>(null);
    const [state, setState] = useState<PublicPageState>('loading');
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let loadedAt = 0;

        // A hidden tab stops polling; it catches up as soon as it's visible again
        const schedule = (delay: number): void => {
            clearTimeout(timer);
            if (document.visibilityState === 'visible') timer = setTimeout(load, delay);
        };

        const load = async (): Promise<void> => {
            let keepPolling = true;

            try {
                const data = await fetchPublicStatusPage(slug);
                if (cancelled) return;
                setPage(data);
                setState('ready');
            } catch (err) {
                if (cancelled) return;

                if (isAxiosError(err) && err.response?.status === 404) {
                    // Unpublished or deleted while open
                    setPage(null);
                    setState('not_found');
                    keepPolling = false;
                } else {
                    // A failed refresh keeps the last data on screen; only a failed first load is an error
                    setState((current) => (current === 'ready' ? current : 'error'));
                }
            }

            loadedAt = Date.now();
            if (keepPolling) schedule(POLL_MS);
        };

        const onVisibilityChange = (): void => schedule(Math.max(0, loadedAt + POLL_MS - Date.now()));

        load();
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            cancelled = true;
            clearTimeout(timer);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [slug, attempt]);

    useEffect(() => {
        return useAuthStore.subscribe((state, previous) => {
            if (previous.user && !state.user) setAttempt((n) => n + 1);
        });
    }, []);

    const retry = (): void => {
        setState('loading');
        setAttempt((n) => n + 1);
    };

    return { page, state, retry };
}
