import type { StatusBucket } from '@/types/models';

// Bars are whole UTC days or hours, so every visitor sees the same boundaries
const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const hourFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });

/** "Thu, 19 Dec 2026" or "19 Dec, 14:00 – 15:00 UTC" */
export function formatBarPeriod(from: string, bucket: StatusBucket): string {
    const start = new Date(from);
    if (bucket === 'day') return dayFormat.format(start);

    return `${hourFormat.format(start)} – ${timeFormat.format(new Date(start.getTime() + 3_600_000))} UTC`;
}

/** "14:32 UTC" */
export function formatUtcTime(iso: string): string {
    return `${timeFormat.format(new Date(iso))} UTC`;
}
