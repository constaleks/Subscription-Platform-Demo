import { useState } from 'react';
import type { ReactNode } from 'react';

import { Link } from 'react-router-dom';
import { MenuIcon } from 'lucide-react';
import { LogoMark } from '@/components/site/LogoMark';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { UserSidebar } from '../user/UserSidebar';
import { useMonitorStatusToasts } from '@/features/user/monitor/useMonitorStatusToasts';

export function UserLayout({ children }: { children: ReactNode }) {
    const [mobileOpen, setMobileOpen] = useState(false);

    // Every authenticated page renders this layout, so down/recovered alerts show up anywhere in the app
    useMonitorStatusToasts();

    return (
        <div className="flex min-h-svh">
            <aside className="sticky top-0 hidden h-svh w-64 shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:block">
                <UserSidebar />
            </aside>

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetContent side="left" className="w-64 bg-sidebar p-0 text-sidebar-foreground">
                    <SheetTitle className="sr-only">Navigation</SheetTitle>
                    <UserSidebar onNavigate={() => setMobileOpen(false)} />
                </SheetContent>
            </Sheet>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/75 px-4 backdrop-blur-lg md:hidden">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="cursor-pointer"
                        onClick={() => setMobileOpen(true)}
                        aria-label="Open navigation">
                        <MenuIcon />
                    </Button>
                    <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
                        <LogoMark />
                        Uptime Monitoring
                    </Link>
                </header>

                <main className="flex-1 p-4 sm:p-6 lg:p-8">
                    <div className="mx-auto w-full max-w-7xl">{children}</div>
                </main>
            </div>
        </div>
    );
}
