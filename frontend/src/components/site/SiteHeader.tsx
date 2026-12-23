import type { MouseEvent } from 'react';

import { Link, useLocation } from 'react-router-dom';
import { CommandIcon } from 'lucide-react';

import { useAuthStore } from '@/features/user/auth/authStore';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AccountMenu } from './AccountMenu';
import { ThemeToggle } from './ThemeToggle';

const SECTIONS = [
    { label: 'Features', id: 'features' },
    { label: 'Pricing', id: 'pricing' },
];

function scrollOnClick(event: MouseEvent, scroll: (behavior: ScrollBehavior) => void) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    scroll(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
}

export function SiteHeader() {
    const status = useAuthStore((s) => s.status);
    const user = useAuthStore((s) => s.user);
    const onHome = useLocation().pathname === '/';

    return (
        <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
            <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-6 px-4">
                <Link
                    to="/"
                    onClick={onHome ? (e) => scrollOnClick(e, (behavior) => window.scrollTo({ top: 0, behavior })) : undefined}
                    className="flex items-center gap-2 font-semibold"
                    aria-label="Uptime Monitoring, home">
                    <CommandIcon className="size-5" />
                    <span className="hidden sm:inline">Uptime Monitoring</span>
                </Link>

                {onHome && (
                    <nav className="hidden items-center gap-5 text-sm text-muted-foreground sm:flex" aria-label="Sections">
                        {SECTIONS.map(({ label, id }) => (
                            <a
                                key={id}
                                href={`#${id}`}
                                onClick={(e) => scrollOnClick(e, (behavior) => document.getElementById(id)?.scrollIntoView({ behavior }))}
                                className="hover:text-foreground">
                                {label}
                            </a>
                        ))}
                    </nav>
                )}

                <div className="ml-auto flex items-center gap-2">
                    <ThemeToggle />
                    {status === 'idle' ? (
                        <Skeleton className="h-7 w-36" />
                    ) : user ? (
                        <>
                            <Button size="sm" render={<Link to="/dashboard" />} nativeButton={false}>
                                Dashboard
                            </Button>
                            <AccountMenu user={user} />
                        </>
                    ) : (
                        <>
                            <Button variant="ghost" size="sm" render={<Link to="/login" />} nativeButton={false}>
                                Log in
                            </Button>
                            <Button size="sm" render={<Link to="/register" />} nativeButton={false}>
                                Sign up
                            </Button>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}
