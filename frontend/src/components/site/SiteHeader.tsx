import { Link, useLocation } from 'react-router-dom';

import { useAuthStore } from '@/features/user/auth/authStore';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AccountMenu } from './AccountMenu';
import { LogoMark } from './LogoMark';
import { HOME_SECTIONS, scrollOnClick } from './scroll';
import { SectionLink } from './SectionLink';
import { ThemeToggle } from './ThemeToggle';

export function SiteHeader() {
    const status = useAuthStore((s) => s.status);
    const user = useAuthStore((s) => s.user);
    const onHome = useLocation().pathname === '/';

    return (
        <header className="sticky top-0 z-40 border-b bg-background/75 backdrop-blur-lg">
            <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-8 px-4">
                <Link
                    to="/"
                    onClick={onHome ? (e) => scrollOnClick(e, (behavior) => window.scrollTo({ top: 0, behavior })) : undefined}
                    className="flex items-center gap-2 font-semibold tracking-tight"
                    aria-label="Uptime Monitoring, home">
                    <LogoMark />
                    <span className="hidden sm:inline">Uptime Monitoring</span>
                </Link>

                {onHome && (
                    <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex" aria-label="Sections">
                        {HOME_SECTIONS.map(({ label, id }) => (
                            <SectionLink key={id} id={id} className="transition-colors hover:text-foreground">
                                {label}
                            </SectionLink>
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
