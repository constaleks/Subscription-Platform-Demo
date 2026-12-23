import type { PublicIncident } from '@/types/models';
import { useNow } from '@/hooks/use-now';
import { cn } from '@/lib/utils';
import { formatDateTime, formatDuration, formatPeriod } from '@/lib/format';
import { LiveDot } from '@/components/site/LiveDot';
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
                    <ul className="flex flex-col">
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
    const state = ongoing ? INCIDENT_STATES.ongoing : INCIDENT_STATES.resolved;

    return (
        <li className="group flex gap-3">
            <div className={cn('flex flex-col items-center pt-1.5', state.className)} aria-hidden>
                {ongoing ? <LiveDot /> : <span className="size-2 shrink-0 rounded-full bg-current" />}
                <span className="mt-1.5 w-px flex-1 bg-border group-last:hidden" />
            </div>
            <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-0.5 pb-4 text-sm group-last:pb-0">
                <span className="font-medium">{incident.monitor}</span>
                <span className={cn('text-xs font-medium', state.className)}>{state.label}</span>
                <span className="text-muted-foreground tabular-nums sm:ml-auto">
                    <time dateTime={incident.started_at}>{formatDateTime(incident.started_at, { utc: true })}</time> ·{' '}
                    <Duration incident={incident} />
                </span>
            </div>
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
