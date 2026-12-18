import { useEffect, useEffectEvent } from 'react';
import { connectEcho } from '@/lib/echo';
import { useAuthStore } from '@/features/user/auth/authStore';
import type { MonitorCheckedEvent } from '@/types/models';

/**
 * Subscribes to the current user's private channel and calls `onChecked`
 * every time the backend finishes a monitor check.
 *
 * Backend: App\Events\MonitorChecked -> PrivateChannel("users.{id}"), broadcastAs("monitor.checked").
 * The leading dot in '.monitor.checked' tells Echo not to prefix the name
 * with the App\Events namespace, because broadcastAs() set a custom name.
 */
export function useMonitorChannel(onChecked: (event: MonitorCheckedEvent) => void): void {
    const userId = useAuthStore((s) => s.user?.id);

    // Always calls the latest onChecked without making it an effect dependency,
    // so a new inline callback on every render doesn't resubscribe.
    const handleChecked = useEffectEvent((event: MonitorCheckedEvent) => onChecked(event));

    useEffect(() => {
        if (userId === undefined) return;

        // connectEcho() is idempotent: it returns the existing connection when there is one.
        const channel = connectEcho().private(`users.${userId}`);
        const listener = (event: MonitorCheckedEvent) => handleChecked(event);

        channel.listen('.monitor.checked', listener);

        return () => {
            // Remove only this listener. Several components can share the channel
            // (e.g. the layout toasts and the monitors table), so we don't leave() it here.
            // Leaving the channel is disconnectEcho()'s job on logout.
            channel.stopListening('.monitor.checked', listener);
        };
    }, [userId]);
}
