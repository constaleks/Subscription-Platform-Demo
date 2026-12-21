import { CircleAlertIcon, CircleCheckIcon } from 'lucide-react';

import type { PublicIncident } from '@/types/models';
import { useNow } from '@/hooks/use-now';
import { cn } from '@/lib/utils';
import { formatDateTime, formatDuration, formatPeriod } from '@/lib/format';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { INCIDENT_STATES } from '../levels';

export function IncidentList({ incidents, days }: { incidents: PublicIncident[]; days: number }) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>
                    <h2>Recent incidents</h2>
                </CardTitle>
                <CardDescription>Last {formatPeriod(days)}, ongoing first</CardDescription>
            </CardHeader>
            <CardContent>
                {incidents.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No incidents in the last {formatPeriod(days)}.</p>
                ) : (
                    <ul className="divide-y">
                        {incidents.map((incident, index) => (
                            <IncidentRow key={index} incident={incident} />
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}

function IncidentRow({ incident }: { incident: PublicIncident }) {
    const ongoing = incident.resolved_at === null;
    const Icon = ongoing ? CircleAlertIcon : CircleCheckIcon;

    return (
        <li className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
            <span className={cn('inline-flex w-24 items-center gap-1.5 font-medium', ongoing ? INCIDENT_STATES.ongoing : INCIDENT_STATES.resolved)}>
                <Icon className="size-4" aria-hidden />
                {ongoing ? 'Ongoing' : 'Resolved'}
            </span>
            <span className="font-medium">{incident.monitor}</span>
            <span className="ml-auto text-muted-foreground tabular-nums">
                <time dateTime={incident.started_at}>{formatDateTime(incident.started_at, { utc: true })}</time> · <Duration incident={incident} />
            </span>
        </li>
    );
}

function Duration({ incident }: { incident: PublicIncident }) {
    // Ticks every second while the incident is ongoing
    const now = useNow();
    const started = Date.parse(incident.started_at);

    if (incident.resolved_at) return <>lasted {formatDuration((Date.parse(incident.resolved_at) - started) / 1000)}</>;

    return <>down for {formatDuration((now - started) / 1000)}</>;
}
