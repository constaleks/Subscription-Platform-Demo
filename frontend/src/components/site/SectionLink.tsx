import type { ReactNode } from 'react';

import { scrollOnClick } from './scroll';

export function SectionLink({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
    return (
        <a
            href={`#${id}`}
            className={className}
            onClick={(e) => scrollOnClick(e, (behavior) => document.getElementById(id)?.scrollIntoView({ behavior }))}>
            {children}
        </a>
    );
}
