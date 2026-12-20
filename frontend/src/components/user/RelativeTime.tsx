import { useNow } from '@/hooks/use-now';
import { formatRelative } from '@/lib/format';

interface RelativeTimeProps {
    value: string | null;
    fallback?: string;
    /** Shown instead of "x seconds ago" once a future timestamp has passed. */
    overdueLabel?: string;
}

export function RelativeTime({ value, fallback = '—', overdueLabel }: RelativeTimeProps) {
    // Re-renders only this element every second, so the label stays current
    const now = useNow();

    if (!value) {
        return <span className="text-muted-foreground">{fallback}</span>;
    }

    const date = new Date(value);
    const isOverdue = overdueLabel !== undefined && date.getTime() <= now;

    return (
        <time dateTime={value} title={date.toLocaleString()}>
            {isOverdue ? overdueLabel : formatRelative(date, now)}
        </time>
    );
}
