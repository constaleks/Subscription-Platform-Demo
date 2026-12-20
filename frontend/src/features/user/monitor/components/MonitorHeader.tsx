import { Link } from 'react-router-dom';
import { ArrowLeftIcon, ExternalLinkIcon, PauseIcon, PencilIcon, PlayIcon, Trash2Icon } from 'lucide-react';

import type { Monitor } from '@/types/models';
import { formatInterval } from '@/lib/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MonitorStatusBadge } from './MonitorStatusBadge';

interface MonitorHeaderProps {
    monitor: Monitor;
    isBusy: boolean;
    onPause: () => void;
    onResume: () => void;
    onDelete: () => void;
}

export function MonitorHeader({ monitor, isBusy, onPause, onResume, onDelete }: MonitorHeaderProps) {
    const settings = [
        monitor.method,
        `every ${formatInterval(monitor.interval_seconds)}`,
        `timeout ${monitor.timeout_seconds}s`,
        `expects ${monitor.expected_status_code ?? 'any 2xx'}`,
    ];

    return (
        <div className="flex flex-col gap-3">
            <Button variant="ghost" size="sm" className="-ml-2 self-start" render={<Link to="/view" />} nativeButton={false}>
                <ArrowLeftIcon />
                Monitors
            </Button>

            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-lg font-semibold break-all">{monitor.name}</h1>
                        <MonitorStatusBadge status={monitor.status} consecutiveFailures={monitor.consecutive_failures} />
                        {!monitor.is_active && (
                            <Badge variant="secondary">{monitor.paused_reason === 'plan_limit' ? 'Paused (plan limit)' : 'Paused'}</Badge>
                        )}
                    </div>
                    <a
                        href={monitor.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-sm break-all text-muted-foreground hover:underline">
                        {monitor.url}
                        <ExternalLinkIcon className="size-3.5 shrink-0" />
                        <span className="sr-only">(opens in a new tab)</span>
                    </a>
                    <p className="text-sm text-muted-foreground">{settings.join(' · ')}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                    {monitor.is_active ? (
                        <Button variant="outline" className="cursor-pointer" disabled={isBusy} onClick={onPause}>
                            <PauseIcon />
                            Pause
                        </Button>
                    ) : (
                        <Button variant="outline" className="cursor-pointer" disabled={isBusy} onClick={onResume}>
                            <PlayIcon />
                            Resume
                        </Button>
                    )}
                    <Button variant="outline" render={<Link to={`/edit/${monitor.id}`} />} nativeButton={false}>
                        <PencilIcon />
                        Edit
                    </Button>
                    <Button variant="outline" className="cursor-pointer text-destructive" disabled={isBusy} onClick={onDelete}>
                        <Trash2Icon />
                        Delete
                    </Button>
                </div>
            </div>
        </div>
    );
}
