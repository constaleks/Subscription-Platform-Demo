import { useLayoutEffect } from 'react';

/**
 * Follows the OS light/dark setting while mounted; the app itself has no theme switch.
 * Set on <html>, so portalled popups (tooltips) follow it too.
 */
export function useSystemTheme(): void {
    useLayoutEffect(() => {
        const query = window.matchMedia('(prefers-color-scheme: dark)');
        const root = document.documentElement;
        const apply = () => {
            root.classList.toggle('dark', query.matches);
            root.style.colorScheme = query.matches ? 'dark' : 'light';
        };

        apply();
        query.addEventListener('change', apply);

        return () => {
            query.removeEventListener('change', apply);
            root.classList.remove('dark');
            root.style.colorScheme = '';
        };
    }, []);
}
