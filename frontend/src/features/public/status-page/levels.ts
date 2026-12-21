import { CircleCheckIcon, CircleDashedIcon, CirclePauseIcon, CircleXIcon, TriangleAlertIcon, type LucideIcon } from 'lucide-react';
import type { OverallStatus, PublicMonitor, StatusBarLevel } from '@/types/models';

/*
 * Status colours, one step per theme, each at least 3:1 against its surface.
 * "No data" stays faint on purpose. Colour is never alone: labels, icons and tooltips carry it too.
 */
const GOOD = 'text-emerald-600 dark:text-emerald-500';
const WARNING = 'text-amber-600 dark:text-amber-400';
const CRITICAL = 'text-red-600 dark:text-red-500';
const NEUTRAL = 'text-muted-foreground';

export const BAR_LEVELS: Record<StatusBarLevel, { label: string; className: string }> = {
    operational: { label: 'No downtime', className: 'bg-emerald-600 dark:bg-emerald-500' },
    minor: { label: 'Minor outage', className: 'bg-amber-600 dark:bg-amber-400' },
    major: { label: 'Major outage', className: 'bg-red-600 dark:bg-red-500' },
    no_data: { label: 'No data', className: 'bg-neutral-200 dark:bg-neutral-700' },
};

interface StatusMeta {
    label: string;
    icon: LucideIcon;
    className: string;
}

export const OVERALL_STATUSES: Record<OverallStatus, StatusMeta> = {
    operational: { label: 'All systems operational', icon: CircleCheckIcon, className: GOOD },
    partial_outage: { label: 'Partial outage', icon: TriangleAlertIcon, className: WARNING },
    major_outage: { label: 'Major outage', icon: CircleXIcon, className: CRITICAL },
    no_data: { label: 'No live data yet', icon: CircleDashedIcon, className: NEUTRAL },
};

export const MONITOR_STATUSES: Record<PublicMonitor['status'], StatusMeta> = {
    up: { label: 'Operational', icon: CircleCheckIcon, className: GOOD },
    down: { label: 'Down', icon: CircleXIcon, className: CRITICAL },
    pending: { label: 'No data yet', icon: CircleDashedIcon, className: NEUTRAL },
    paused: { label: 'Paused', icon: CirclePauseIcon, className: NEUTRAL },
};

export const INCIDENT_STATES = {
    ongoing: CRITICAL,
    resolved: GOOD,
};
