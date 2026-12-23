import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface SegmentedControlProps<T extends string | number> {
    label: string;
    options: ReadonlyArray<{ value: T; label: ReactNode }>;
    value: T;
    onChange: (value: T) => void;
}

export function SegmentedControl<T extends string | number>({ label, options, value, onChange }: SegmentedControlProps<T>) {
    return (
        <div className="inline-flex items-center gap-1 rounded-lg bg-muted p-1" role="group" aria-label={label}>
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={option.value === value}
                    onClick={() => onChange(option.value)}
                    className={cn(
                        'inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
                        option.value === value && 'bg-card text-foreground shadow-sm ring-1 ring-foreground/10',
                    )}>
                    {option.label}
                </button>
            ))}
        </div>
    );
}
