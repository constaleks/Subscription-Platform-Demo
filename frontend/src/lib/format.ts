const relativeFormatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

/** "5 seconds ago", "in 3 minutes" */
export function formatRelative(date: Date, now: number): string {
    const seconds = Math.round((date.getTime() - now) / 1000);
    const abs = Math.abs(seconds);

    if (abs < 60) return relativeFormatter.format(seconds, 'second');
    if (abs < 3600) return relativeFormatter.format(Math.round(seconds / 60), 'minute');
    if (abs < 86400) return relativeFormatter.format(Math.round(seconds / 3600), 'hour');
    return relativeFormatter.format(Math.round(seconds / 86400), 'day');
}

/** Check interval: "15m", "1h" */
export function formatInterval(seconds: number): string {
    if (seconds % 3600 === 0) return `${seconds / 3600}h`;
    if (seconds % 60 === 0) return `${seconds / 60}m`;
    return `${seconds}s`;
}

/** "45s", "9m 12s", "2h 5m", "3d 4h": the two largest units, stopping at a zero ("2h", not "2h 0m") */
export function formatDuration(totalSeconds: number): string {
    const units = [
        ['d', 86400],
        ['h', 3600],
        ['m', 60],
        ['s', 1],
    ] as const;
    const parts: string[] = [];
    let rest = Math.max(0, Math.round(totalSeconds));

    for (const [label, size] of units) {
        const value = Math.floor(rest / size);
        rest -= value * size;

        if (value > 0) parts.push(`${value}${label}`);
        else if (parts.length > 0) break;

        if (parts.length === 2) break;
    }

    return parts.join(' ') || '0s';
}

/** Uptime: "99.82%", "100%"; null means no checks, which is not 0% */
export function formatPercent(value: number | null): string {
    if (value === null) return '—';
    return `${value === 100 ? '100' : value.toFixed(2)}%`;
}

export function formatMs(ms: number | null): string {
    if (ms === null) return '—';
    return ms >= 10_000 ? `${(ms / 1000).toFixed(1)} s` : `${ms.toLocaleString()} ms`;
}

/** "14 Dec, 10:02"; with utc: "14 Dec, 10:02 UTC" */
export function formatDateTime(iso: string, options: { seconds?: boolean; utc?: boolean } = {}): string {
    const text = new Date(iso).toLocaleString(undefined, {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        ...(options.seconds ? { second: '2-digit' } : {}),
        ...(options.utc ? { timeZone: 'UTC' } : {}),
    });

    return options.utc ? `${text} UTC` : text;
}

/** "24 hours", "7 days" */
export function formatPeriod(days: number): string {
    return days === 1 ? '24 hours' : `${days} days`;
}
