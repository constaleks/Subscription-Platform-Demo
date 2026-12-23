import type { ReactNode } from 'react';

export function SectionHeading({
    eyebrow,
    title,
    text,
    children,
}: {
    eyebrow: string;
    title: string;
    text?: string;
    children?: ReactNode;
}) {
    return (
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
            <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">{eyebrow}</p>
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{title}</h2>
            {text && <p className="text-pretty text-muted-foreground">{text}</p>}
            {children}
        </div>
    );
}
