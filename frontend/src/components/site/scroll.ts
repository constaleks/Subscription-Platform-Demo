import type { MouseEvent } from 'react';

export const HOME_SECTIONS = [
    { label: 'Features', id: 'features' },
    { label: 'How it works', id: 'how-it-works' },
    { label: 'Pricing', id: 'pricing' },
];

// Glides within the page instead of jumping. Ctrl/Cmd/Shift-clicks still open a new tab or window.
export function scrollOnClick(event: MouseEvent, scroll: (behavior: ScrollBehavior) => void): void {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    scroll(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
}
