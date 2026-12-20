export interface Delta {
    /** Signed, e.g. "+0.12%" or "−14 ms" */
    text: string;
    direction: 'up' | 'down' | 'none';
    /** Whether the change is an improvement; null when nothing changed */
    better: boolean | null;
    /** Read out by screen readers, e.g. "compared with the previous 24 hours" */
    context: string;
}

/** The change from the previous period; null when there is nothing to compare with */
export function compare(
    current: number | null,
    previous: number | null | undefined,
    { higherIsBetter, format, context }: { higherIsBetter: boolean; format: (absolute: number) => string; context: string },
): Delta | null {
    if (current === null || previous === null || previous === undefined) return null;

    const difference = current - previous;
    if (Math.abs(difference) < 0.005) return { text: 'No change', direction: 'none', better: null, context };

    return {
        text: `${difference > 0 ? '+' : '−'}${format(Math.abs(difference))}`,
        direction: difference > 0 ? 'up' : 'down',
        better: difference > 0 === higherIsBetter,
        context,
    };
}
