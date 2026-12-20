import type { MonitorStatus } from '@/types/models';
import { Badge } from '@/components/ui/badge';

const dotStyles: Record<MonitorStatus, string> = {
    up: 'bg-green-500',
    down: 'bg-red-500',
    pending: 'bg-muted-foreground',
};

export function MonitorStatusBadge({ status, consecutiveFailures = 0 }: { status: MonitorStatus; consecutiveFailures?: number }) {
    return (
        <Badge variant="outline" className="gap-1.5 px-1.5 capitalize">
            <span className={`size-2 rounded-full ${dotStyles[status]}`} />
            {status}
            {status === 'down' && consecutiveFailures > 1 && <span className="text-muted-foreground">×{consecutiveFailures}</span>}
        </Badge>
    );
}
