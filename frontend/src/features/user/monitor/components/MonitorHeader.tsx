import { Link } from 'react-router-dom';
import { ArrowLeftIcon, ExternalLinkIcon, PauseIcon, PencilIcon, PlayIcon, Trash2Icon } from 'lucide-react';

import type { Monitor } from '@/types/models';
import { formatInterval } from '@/lib/format';
import { StatusBadge } from '@/components/user/StatusBadge';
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
        `Every ${formatInterval(monitor.interval_seconds)}`,
        `Timeout ${monitor.timeout_seconds}s`,
        `Expects ${monitor.expected_status_code ?? 'any 2xx'}`,
    ];

    return (
        <div className="flex flex-col gap-4">
            <Button
                variant="ghost"
                size="sm"
                className="-ml-2 self-start text-muted-foreground"
                render={<Link to="/view" />}
                nativeButton={false}>
                <ArrowLeftIcon />
                Monitors
            </Button>

            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-2xl font-semibold tracking-tight break-all">{monitor.name}</h1>
                        <MonitorStatusBadge status={monitor.status} consecutiveFailures={monitor.consecutive_failures} />
                        {!monitor.is_active && (
                            <StatusBadge tone="muted">{monitor.paused_reason === 'plan_limit' ? 'Paused (plan limit)' : 'Paused'}</StatusBadge>
                        )}
                    </div>
                    <a
                        href={monitor.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 self-start text-sm break-all text-muted-foreground hover:text-foreground hover:underline">
                        {monitor.url}
                        <ExternalLinkIcon className="size-3.5 shrink-0" />
                        <span className="sr-only">(opens in a new tab)</span>
                    </a>
                    <ul className="flex flex-wrap gap-1.5" aria-label="Check settings">
                        {settings.map((setting) => (
                            <li key={setting} className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">
                                {setting}
                            </li>
                        ))}
                    </ul>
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
                    <Button
                        variant="outline"
                        className="cursor-pointer text-destructive hover:text-destructive"
                        disabled={isBusy}
                        onClick={onDelete}>
                        <Trash2Icon />
                        Delete
                    </Button>
                </div>
            </div>
        </div>
    );
}
