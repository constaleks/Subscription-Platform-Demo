import { Link } from 'react-router-dom';
import { ArrowRightIcon } from 'lucide-react';

import { useAuthStore } from '@/features/user/auth/authStore';
import { Glow } from '@/components/site/Glow';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const CTA = 'h-10 px-4 shadow-lg shadow-primary/25';

export function ClosingCta() {
    const status = useAuthStore((s) => s.status);
    const user = useAuthStore((s) => s.user);

    return (
        <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:py-24">
            <div className="relative isolate overflow-hidden rounded-3xl bg-card px-6 py-14 text-center ring-1 ring-foreground/10 sm:px-12 sm:py-20">
                <Glow at="bottom" />
                <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                    {user ? 'Pick up where you left off' : 'Add your first monitor in a minute'}
                </h2>
                <p className="mx-auto mt-3 max-w-xl text-pretty text-muted-foreground">
                    {user
                        ? 'Your monitors, charts and status page are waiting in the dashboard.'
                        : 'The Free plan needs no card. Upgrade when you need more monitors or faster checks.'}
                </p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                    {status === 'idle' ? (
                        <Skeleton className="h-10 w-44" />
                    ) : user ? (
                        <Button size="lg" className={CTA} render={<Link to="/dashboard" />} nativeButton={false}>
                            Open dashboard
                            <ArrowRightIcon data-icon="inline-end" />
                        </Button>
                    ) : (
                        <>
                            <Button size="lg" className={CTA} render={<Link to="/register" />} nativeButton={false}>
                                Start for free
                                <ArrowRightIcon data-icon="inline-end" />
                            </Button>
                            <Button size="lg" variant="outline" className="h-10 px-4" render={<Link to="/login" />} nativeButton={false}>
                                Log in
                            </Button>
                        </>
                    )}
                </div>
            </div>
        </section>
    );
}
