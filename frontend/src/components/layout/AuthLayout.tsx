import type { ReactNode } from 'react';

import { Link } from 'react-router-dom';

import { Glow } from '@/components/site/Glow';
import { LogoMark } from '@/components/site/LogoMark';
import { ThemeToggle } from '@/components/site/ThemeToggle';

export function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <div className="relative isolate flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
            <Glow />
            <div className="flex w-full max-w-sm flex-col gap-6">
                <Link to="/" className="flex items-center gap-2 self-center font-semibold tracking-tight">
                    <LogoMark />
                    Uptime Monitoring
                </Link>
                {children}
            </div>
            <div className="absolute top-4 right-4">
                <ThemeToggle />
            </div>
        </div>
    );
}
