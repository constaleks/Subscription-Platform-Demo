import { useId, useRef, useState, type KeyboardEvent } from 'react';

import type { PublicMonitor, StatusBar, StatusBucket } from '@/types/models';
import { cn } from '@/lib/utils';
import { formatDuration, formatPercent } from '@/lib/format';
import { Tooltip, TooltipContent } from '@/components/ui/tooltip';
import { BAR_LEVELS } from '../levels';
import { formatBarPeriod } from '../format';

/** Phones show only the latest bars: 90 would be too thin to point at */
const MOBILE_BARS = 30;

interface ActiveBar {
    index: number;
    element: Element;
    /** Closing keeps the last bar, so the tooltip doesn't empty while it fades out */
    open: boolean;
}

/**
 * One strip per monitor with a single shared tooltip. Mouse: hover. Touch: tap, tap elsewhere to close.
 * Keyboard: the strip is one tab stop (a slider over the bars), moved with the arrow keys, Home and End.
 */
export function UptimeBars({ monitor, bucket }: { monitor: PublicMonitor; bucket: StatusBucket }) {
    const { bars } = monitor;
    const stripRef = useRef<HTMLDivElement>(null);
    const summaryId = useId();
    const [active, setActive] = useState<ActiveBar | null>(null);

    const last = bars.length - 1;
    const firstOnMobile = Math.max(0, bars.length - MOBILE_BARS);
    const openIndex = active?.open ? active.index : null;
    const current = openIndex ?? last;

    const show = (index: number): void => {
        const element = stripRef.current?.children[index];
        if (element) setActive({ index, element, open: true });
    };

    const hide = (): void => setActive((bar) => bar && { ...bar, open: false });

    const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
        if (e.key === 'Escape') {
            hide();
            return;
        }

        const first = window.matchMedia('(min-width: 40rem)').matches ? 0 : firstOnMobile;
        const targets: Record<string, number> = {
            ArrowLeft: current - 1,
            ArrowDown: current - 1,
            ArrowRight: current + 1,
            ArrowUp: current + 1,
            Home: first,
            End: last,
        };
        const target = targets[e.key];
        if (target === undefined) return;

        e.preventDefault();
        show(Math.min(last, Math.max(first, target)));
    };

    if (bars.length === 0) return null;

    return (
        <div className="flex flex-col gap-1.5">
            <div
                ref={stripRef}
                role="slider"
                tabIndex={0}
                aria-label={`${monitor.name}, uptime history`}
                aria-describedby={summaryId}
                aria-valuemin={0}
                aria-valuemax={last}
                aria-valuenow={current}
                aria-valuetext={`${formatBarPeriod(bars[current].from, bucket)}: ${describeBar(bars[current])}`}
                onKeyDown={handleKeyDown}
                onFocus={(e) => {
                    // Keyboard focus opens on the latest bar; a tap or click already picked its bar
                    if (openIndex === null && e.currentTarget.matches(':focus-visible')) show(last);
                }}
                onBlur={hide}
                onPointerLeave={(e) => {
                    if (e.pointerType === 'mouse') hide();
                }}
                className="flex h-8 gap-[2px] rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                {bars.map((bar, index) => (
                    <div
                        key={bar.from}
                        onPointerEnter={(e) => setActive({ index, element: e.currentTarget, open: true })}
                        className={cn(
                            'min-w-0 flex-1 rounded-[2px] transition-opacity',
                            BAR_LEVELS[bar.level].className,
                            index < firstOnMobile && 'hidden sm:block',
                            openIndex === index && 'opacity-60',
                        )}
                    />
                ))}
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground" aria-hidden>
                <span className="sm:hidden">{periodAgo(Math.min(bars.length, MOBILE_BARS), bucket)}</span>
                <span className="hidden sm:inline">{periodAgo(bars.length, bucket)}</span>
                <span className="h-px flex-1 bg-border" />
                <span className="font-medium text-foreground tabular-nums">{formatPercent(monitor.uptime_percent)} uptime</span>
                <span className="h-px flex-1 bg-border" />
                <span>{bucket === 'day' ? 'Today' : 'Now'}</span>
            </div>

            <p id={summaryId} className="sr-only">
                {summarize(monitor, bucket)}
            </p>

            <Tooltip open={openIndex !== null}>
                <TooltipContent anchor={active?.element} sideOffset={8} className="pointer-events-none flex-col items-start gap-1">
                    {active && <BarDetails bar={bars[active.index]} bucket={bucket} />}
                </TooltipContent>
            </Tooltip>
        </div>
    );
}

function BarDetails({ bar, bucket }: { bar: StatusBar; bucket: StatusBucket }) {
    return (
        <>
            <span className="font-medium">{formatBarPeriod(bar.from, bucket)}</span>
            <span className="flex items-center gap-1.5">
                <span className={cn('size-2 shrink-0 rounded-[2px]', BAR_LEVELS[bar.level].className)} aria-hidden />
                {describeBar(bar)}
            </span>
        </>
    );
}

/** "Minor outage · down 10m · 99.31% uptime" */
function describeBar(bar: StatusBar): string {
    const parts = [BAR_LEVELS[bar.level].label];
    if (bar.downtime_seconds > 0) parts.push(`down ${formatDuration(bar.downtime_seconds)}`);
    if (bar.uptime_percent !== null) parts.push(`${formatPercent(bar.uptime_percent)} uptime`);

    return parts.join(' · ');
}

function periodAgo(count: number, bucket: StatusBucket): string {
    return `${count} ${bucket === 'day' ? 'days' : 'hours'} ago`;
}

function summarize(monitor: PublicMonitor, bucket: StatusBucket): string {
    const unit = bucket === 'day' ? 'days' : 'hours';
    const major = monitor.bars.filter((bar) => bar.level === 'major').length;
    const minor = monitor.bars.filter((bar) => bar.level === 'minor').length;
    const uptime = monitor.uptime_percent === null ? 'No checks' : `${formatPercent(monitor.uptime_percent)} uptime`;
    const outages = major + minor === 0 ? 'No outages.' : `${major + minor} ${unit} with outages: ${major} major, ${minor} minor.`;

    return `${uptime} over the last ${monitor.bars.length} ${unit}. ${outages}`;
}
