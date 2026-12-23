import type { User } from '@/types/models';

import { Link } from 'react-router-dom';
import { ArrowRightIcon } from 'lucide-react';

import { useAuthStore } from '@/features/user/auth/authStore';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ExampleStatusCard } from './ExampleStatusCard';

export function Hero() {
    const status = useAuthStore((s) => s.status);
    const user = useAuthStore((s) => s.user);

    return (
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-16 sm:py-24 lg:grid-cols-2">
            <div className="flex flex-col gap-6">
                {user && <WelcomeLine user={user} />}
                <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
                    Know when your site goes down, before your users do
                </h1>
                <p className="max-w-xl text-lg text-pretty text-muted-foreground">
                    HTTP checks as often as every 5 minutes, email alerts on downtime and recovery, and a public status page for your users.
                </p>
                <div className="flex flex-wrap gap-3">
                    {status === 'idle' ? (
                        <Skeleton className="h-9 w-64" />
                    ) : user ? (
                        <Button size="lg" render={<Link to="/dashboard" />} nativeButton={false}>
                            Open dashboard
                            <ArrowRightIcon data-icon="inline-end" />
                        </Button>
                    ) : (
                        <>
                            <Button size="lg" render={<Link to="/register" />} nativeButton={false}>
                                Start for free
                                <ArrowRightIcon data-icon="inline-end" />
                            </Button>
                            <Button size="lg" variant="outline" render={<Link to="/login" />} nativeButton={false}>
                                Log in
                            </Button>
                        </>
                    )}
                </div>
            </div>
            <ExampleStatusCard />
        </section>
    );
}

function WelcomeLine({ user }: { user: User }) {
    return (
        <p className="text-sm text-muted-foreground">
            Welcome back, <span className="font-medium text-foreground">{user.name}</span> ·{' '}
            <span className="capitalize">{user.plan.key}</span> plan · {user.monitors_count} of {user.plan.max_monitors} monitors
        </p>
    );
}
