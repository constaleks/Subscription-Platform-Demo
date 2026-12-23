import type { ReactNode } from 'react';

import { CircleAlertIcon, Loader2Icon } from 'lucide-react';

export function LoadingPanel({ children }: { children: ReactNode }) {
    return (
        <div
            role="status"
            className="flex flex-col items-center gap-3 rounded-xl bg-card p-8 text-center text-sm text-muted-foreground ring-1 ring-foreground/10">
            <Loader2Icon className="size-5 animate-spin text-primary" aria-hidden />
            {children}
        </div>
    );
}

export function ErrorPanel({ children, action }: { children: ReactNode; action?: ReactNode }) {
    return (
        <div
            role="alert"
            className="flex flex-col items-center gap-3 rounded-xl bg-destructive/5 p-8 text-center text-sm ring-1 ring-destructive/20">
            <CircleAlertIcon className="size-5 text-destructive" aria-hidden />
            <p className="font-medium">{children}</p>
            {action}
        </div>
    );
}
