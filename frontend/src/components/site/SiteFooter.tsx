import type { ReactNode } from 'react';

import { Link, useLocation } from 'react-router-dom';

import { useAuthStore } from '@/features/user/auth/authStore';
import { LogoMark } from './LogoMark';
import { HOME_SECTIONS } from './scroll';
import { SectionLink } from './SectionLink';

const LINK = 'text-muted-foreground transition-colors hover:text-foreground';

export function SiteFooter() {
    const status = useAuthStore((s) => s.status);
    const user = useAuthStore((s) => s.user);
    // Like the header: product links belong to the home page only
    const onHome = useLocation().pathname === '/';

    return (
        <footer className="border-t">
            <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:grid-cols-[1fr_auto_auto] sm:gap-16">
                <div className="flex flex-col gap-3">
                    <span className="flex items-center gap-2 font-semibold tracking-tight">
                        <LogoMark />
                        Uptime Monitoring
                    </span>
                    <p className="max-w-xs text-sm text-muted-foreground">
                        HTTP uptime checks, email alerts on downtime and recovery, and a public status page for your users.
                    </p>
                </div>

                {onHome && (
                    <FooterColumn title="Product">
                        {HOME_SECTIONS.map(({ label, id }) => (
                            <li key={id}>
                                <SectionLink id={id} className={LINK}>
                                    {label}
                                </SectionLink>
                            </li>
                        ))}
                    </FooterColumn>
                )}

                {status !== 'idle' && (
                    <FooterColumn title="Account">
                        {user ? (
                            <>
                                <FooterLink to="/dashboard">Dashboard</FooterLink>
                                <FooterLink to="/billing">Billing</FooterLink>
                            </>
                        ) : (
                            <>
                                <FooterLink to="/login">Log in</FooterLink>
                                <FooterLink to="/register">Sign up</FooterLink>
                            </>
                        )}
                    </FooterColumn>
                )}
            </div>
            <div className="border-t">
                <p className="mx-auto w-full max-w-6xl px-4 py-5 text-xs text-muted-foreground">
                    Demo project · payments run in Stripe test mode
                </p>
            </div>
        </footer>
    );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div className="flex flex-col gap-3">
            <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">{title}</p>
            <ul className="flex flex-col gap-2 text-sm">{children}</ul>
        </div>
    );
}

function FooterLink({ to, children }: { to: string; children: ReactNode }) {
    return (
        <li>
            <Link to={to} className={LINK}>
                {children}
            </Link>
        </li>
    );
}
