import { CircleCheckIcon, CircleDashedIcon, CirclePauseIcon, CircleXIcon, TriangleAlertIcon, type LucideIcon } from 'lucide-react';
import type { OverallStatus, PublicMonitor, StatusBarLevel } from '@/types/models';

/*
 * Status colours come from the theme (success, warning, destructive), with a step for each mode.
 * "No data" stays faint on purpose. Colour is never alone: labels, icons and tooltips carry it too.
 */
const GOOD = 'text-success';
const WARNING = 'text-warning';
const CRITICAL = 'text-destructive';
const NEUTRAL = 'text-muted-foreground';
// Small text needs 4.5:1, which the light success step misses on white
const GOOD_TEXT = 'text-emerald-700 dark:text-emerald-400';

export const BAR_LEVELS: Record<StatusBarLevel, { label: string; className: string }> = {
    operational: { label: 'No downtime', className: 'bg-success' },
    minor: { label: 'Minor outage', className: 'bg-warning' },
    major: { label: 'Major outage', className: 'bg-destructive' },
    no_data: { label: 'No data', className: 'bg-muted-foreground/25' },
};

interface StatusMeta {
    label: string;
    icon: LucideIcon;
    className: string;
}

export const OVERALL_STATUSES: Record<OverallStatus, StatusMeta & { tint: string }> = {
    operational: { label: 'All systems operational', icon: CircleCheckIcon, className: GOOD, tint: 'bg-success/10 ring-success/25' },
    partial_outage: { label: 'Partial outage', icon: TriangleAlertIcon, className: WARNING, tint: 'bg-warning/10 ring-warning/25' },
    major_outage: { label: 'Major outage', icon: CircleXIcon, className: CRITICAL, tint: 'bg-destructive/10 ring-destructive/25' },
    no_data: { label: 'No live data yet', icon: CircleDashedIcon, className: NEUTRAL, tint: 'bg-muted/50 ring-foreground/10' },
};

export const MONITOR_STATUSES: Record<PublicMonitor['status'], StatusMeta> = {
    up: { label: 'Operational', icon: CircleCheckIcon, className: GOOD },
    down: { label: 'Down', icon: CircleXIcon, className: CRITICAL },
    pending: { label: 'No data yet', icon: CircleDashedIcon, className: NEUTRAL },
    paused: { label: 'Paused', icon: CirclePauseIcon, className: NEUTRAL },
};

export const INCIDENT_STATES = {
    ongoing: { label: 'Ongoing', className: CRITICAL },
    resolved: { label: 'Resolved', className: GOOD_TEXT },
};
