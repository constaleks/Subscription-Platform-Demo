import { Link } from 'react-router-dom';
import { CircleCheckIcon, CircleXIcon, ClockIcon } from 'lucide-react';

import type { Monitor } from '@/types/models';
import { StatTile } from '@/features/user/performance/components/StatTile';

const NAMES_SHOWN = 3;

/** Live: active monitors only, a paused monitor keeps its last status but isn't being checked */
export function StatusTile({ monitors }: { monitors: Monitor[] }) {
    const active = monitors.filter((monitor) => monitor.is_active);
    const down = active.filter((monitor) => monitor.status === 'down');
    const up = active.filter((monitor) => monitor.status === 'up').length;
    const pending = active.filter((monitor) => monitor.status === 'pending').length;

    let value;
    if (active.length === 0) {
        value = <span className="text-muted-foreground">Nothing active</span>;
    } else if (down.length > 0) {
        value = (
            <span className="inline-flex items-center gap-2">
                <CircleXIcon className="size-6 text-red-500" />
                {down.length} down
            </span>
        );
    } else if (pending === active.length) {
        value = (
            <span className="inline-flex items-center gap-2">
                <ClockIcon className="size-6 text-muted-foreground" />
                Waiting
            </span>
        );
    } else {
        value = (
            <span className="inline-flex items-center gap-2">
                <CircleCheckIcon className="size-6 text-green-600 dark:text-green-500" />
                All up
            </span>
        );
    }

    return (
        <StatTile
            label="Status right now"
            value={value}
            footer={
                <>
                    <span className="font-medium text-foreground">
                        {active.length === 0 ? 'Resume a monitor to start checking' : `${up} up · ${down.length} down · ${pending} waiting`}
                    </span>
                    {down.length > 0 && (
                        <span className="flex flex-wrap gap-x-2">
                            {down.slice(0, NAMES_SHOWN).map((monitor) => (
                                <Link key={monitor.id} to={`/view/${monitor.id}`} className="text-destructive hover:underline">
                                    {monitor.name}
                                </Link>
                            ))}
                            {down.length > NAMES_SHOWN && <span>and {down.length - NAMES_SHOWN} more</span>}
                        </span>
                    )}
                </>
            }
        />
    );
}
