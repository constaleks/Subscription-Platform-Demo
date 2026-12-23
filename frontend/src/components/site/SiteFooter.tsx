import { CommandIcon } from 'lucide-react';

export function SiteFooter() {
    return (
        <footer className="border-t">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <span className="flex items-center gap-2 font-medium text-foreground">
                    <CommandIcon className="size-4" />
                    Uptime Monitoring
                </span>
                <span>Demo project · payments run in Stripe test mode</span>
            </div>
        </footer>
    );
}
