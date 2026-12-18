import { toast } from 'sonner';
import { useMonitorChannel } from '@/features/user/monitor/useMonitorChannel';
import type { MonitorCheck } from '@/types/models';

/**
 * Shows a toast when a monitor goes down or recovers, on any page that uses it.
 * Fires only on real transitions (the same ones that open/resolve incidents on the backend),
 * not on every check.
 */
export function useMonitorStatusToasts(): void {
    useMonitorChannel(({ monitor, check, previous_status }) => {
        if (previous_status !== 'down' && monitor.status === 'down') {
            toast.error(`"${monitor.name}" is down`, { description: failureReason(check) });
        } else if (previous_status === 'down' && monitor.status === 'up') {
            toast.success(`"${monitor.name}" is back up`, {
                description: check.response_time_ms !== null ? `Responded in ${check.response_time_ms} ms` : undefined,
            });
        }
    });
}

function failureReason(check: MonitorCheck): string | undefined {
    if (check.error_type_label) return check.error_type_label;
    if (check.http_status_code !== null) return `Unexpected status ${check.http_status_code}`;
    return undefined;
}
