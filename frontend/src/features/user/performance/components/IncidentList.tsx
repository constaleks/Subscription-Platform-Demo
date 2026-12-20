import { Link } from 'react-router-dom';
import { CircleAlertIcon, CircleCheckIcon } from 'lucide-react';

import type { IncidentPage } from '@/api/user/stats';
import type { Incident } from '@/types/models';
import { useNow } from '@/hooks/use-now';
import { formatDateTime, formatDuration, formatPeriod } from '@/lib/format';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface IncidentListProps {
    page: IncidentPage;
    days: number;
    /** On the dashboard: which monitor each incident belongs to */
    showMonitor: boolean;
}

export function IncidentList({ page, days, showMonitor }: IncidentListProps) {
    const { incidents, total } = page;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Incidents</CardTitle>
                <CardDescription>Last {formatPeriod(days)}, ongoing first</CardDescription>
            </CardHeader>
            <CardContent>
                {incidents.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No incidents in the last {formatPeriod(days)}.</p>
                ) : (
                    <ul className="divide-y">
                        {incidents.map((incident) => (
                            <IncidentRow key={incident.id} incident={incident} showMonitor={showMonitor} />
                        ))}
                    </ul>
                )}
                {total > incidents.length && (
                    <p className="pt-3 text-sm text-muted-foreground">
                        And {(total - incidents.length).toLocaleString()} more in this period.
                    </p>
                )}
            </CardContent>
        </Card>
    );
}

function IncidentRow({ incident, showMonitor }: { incident: Incident; showMonitor: boolean }) {
    return (
        <li className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
            {incident.is_ongoing ? (
                <span className="inline-flex w-24 items-center gap-1.5 font-medium text-destructive">
                    <CircleAlertIcon className="size-4" />
                    Ongoing
                </span>
            ) : (
                <span className="inline-flex w-24 items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                    <CircleCheckIcon className="size-4" />
                    Resolved
                </span>
            )}
            {showMonitor && incident.monitor && (
                <Link to={`/view/${incident.monitor.id}`} className="font-medium hover:underline">
                    {incident.monitor.name}
                </Link>
            )}
            <span className="text-muted-foreground" title={incident.error_message ?? undefined}>
                {incident.error_type_label ?? 'Down'}
            </span>
            <span className="ml-auto text-muted-foreground tabular-nums">
                <time dateTime={incident.started_at}>{formatDateTime(incident.started_at)}</time> · <Duration incident={incident} />
            </span>
        </li>
    );
}

function Duration({ incident }: { incident: Incident }) {
    // Ticks every second for an ongoing incident
    const now = useNow();

    if (!incident.is_ongoing) return <>lasted {formatDuration(incident.duration_seconds)}</>;

    return <>down for {formatDuration((now - Date.parse(incident.started_at)) / 1000)}</>;
}
