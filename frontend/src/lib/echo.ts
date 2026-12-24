import Echo from 'laravel-echo';
import Pusher, { type ChannelAuthorizationCallback } from 'pusher-js';
import { api } from '@/api/user/client';

type ChannelAuthorizationData = NonNullable<Parameters<ChannelAuthorizationCallback>[1]>;

declare global {
    interface Window {
        Pusher: typeof Pusher;
    }
}

window.Pusher = Pusher;

let echo: Echo<'reverb'> | null = null;

/**
 * Lazily created so guests (login/register pages) never open a socket.
 * Private channel auth goes through api rather than Echo's default
 * fetch, so it carries the Sanctum session cookie + XSRF header exactly
 * like every other API call.
 */
export function connectEcho(): Echo<'reverb'> {
    if (echo) return echo;

    // Empty values (production image) mean the page's own origin
    const scheme = (import.meta.env.VITE_REVERB_SCHEME ?? 'http') || window.location.protocol.slice(0, -1);
    const host = (import.meta.env.VITE_REVERB_HOST ?? 'localhost') || window.location.hostname;
    const port = Number((import.meta.env.VITE_REVERB_PORT ?? 8080) || window.location.port || (scheme === 'https' ? 443 : 80));

    echo = new Echo({
        broadcaster: 'reverb',
        key: import.meta.env.VITE_REVERB_APP_KEY,
        wsHost: host,
        wsPort: port,
        wssPort: port,
        forceTLS: scheme === 'https',
        enabledTransports: ['ws', 'wss'],
        authorizer: (channel: { name: string }) => ({
            authorize: (socketId: string, callback: ChannelAuthorizationCallback) => {
                api.post<ChannelAuthorizationData>('/api/broadcasting/auth', { socket_id: socketId, channel_name: channel.name })
                    .then((response) => callback(null, response.data))
                    .catch((error) => callback(error, null));
            },
        }),
    });

    return echo;
}

export function disconnectEcho(): void {
    echo?.disconnect();
    echo = null;
}
