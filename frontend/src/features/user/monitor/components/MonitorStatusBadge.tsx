import type { MonitorStatus } from '@/types/models';
import { StatusBadge, type StatusTone } from '@/components/user/StatusBadge';

const TONES: Record<MonitorStatus, StatusTone> = {
    up: 'success',
    down: 'destructive',
    pending: 'muted',
};

export function MonitorStatusBadge({ status, consecutiveFailures = 0 }: { status: MonitorStatus; consecutiveFailures?: number }) {
    return (
        <StatusBadge tone={TONES[status]} className="capitalize">
            {status}
            {status === 'down' && consecutiveFailures > 1 && <span className="text-muted-foreground">×{consecutiveFailures}</span>}
        </StatusBadge>
    );
}
