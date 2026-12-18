import { useSyncExternalStore } from 'react';

/**
 * A shared "current time" clock for relative labels ("5 seconds ago", "in 3 minutes").
 *
 * All subscribers share one interval, which only runs while something is subscribed.
 * Components that call useNow() re-render once per tick; their parents don't.
 */
const TICK_MS = 1000;

const listeners = new Set<() => void>();
let now = Date.now();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(listener: () => void): () => void {
    listeners.add(listener);

    if (timer === null) {
        // The clock may have been idle (no table on screen), so refresh before the first tick
        now = Date.now();
        timer = setInterval(() => {
            now = Date.now();
            listeners.forEach((notify) => notify());
        }, TICK_MS);
    }

    return () => {
        listeners.delete(listener);
        if (listeners.size === 0 && timer !== null) {
            clearInterval(timer);
            timer = null;
        }
    };
}

function getSnapshot(): number {
    return now;
}

export function useNow(): number {
    return useSyncExternalStore(subscribe, getSnapshot);
}
