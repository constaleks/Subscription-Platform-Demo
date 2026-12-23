import type { User } from '@/types/models';

import { Link } from 'react-router-dom';
import { ArrowRightIcon, CheckIcon } from 'lucide-react';

import { useAuthStore } from '@/features/user/auth/authStore';
import { Glow } from '@/components/site/Glow';
import { GradientText } from '@/components/site/GradientText';
import { LiveDot } from '@/components/site/LiveDot';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ExampleStatusCard } from './ExampleStatusCard';

const CTA = 'h-10 px-4 shadow-lg shadow-primary/25';

export function Hero() {
    const status = useAuthStore((s) => s.status);
    const user = useAuthStore((s) => s.user);

    return (
        <section className="relative isolate overflow-hidden">
            <Glow />
            <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pt-16 pb-12 sm:pt-24 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
                <div className="flex min-w-0 flex-col items-start gap-6">
                    <span className="inline-flex max-w-full items-center gap-2 rounded-full border bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
                        <LiveDot className="text-primary" />
                        {user ? <WelcomeLine user={user} /> : 'Real-time uptime monitoring'}
                    </span>
                    <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                        Know when your site goes down, <GradientText>before your users do</GradientText>
                    </h1>
                    <p className="max-w-xl text-lg text-pretty text-muted-foreground">
                        HTTP checks as often as every 5 minutes, email alerts on downtime and recovery, and a public status page for your
                        users.
                    </p>
                    <div className="flex flex-wrap gap-3">
                        {status === 'idle' ? (
                            <Skeleton className="h-10 w-64" />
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
                                <Button
                                    size="lg"
                                    variant="outline"
                                    className="h-10 px-4"
                                    render={<Link to="/login" />}
                                    nativeButton={false}>
                                    Log in
                                </Button>
                            </>
                        )}
                    </div>
                    {status === 'unauthenticated' && (
                        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                            {['Free plan', 'No card needed'].map((perk) => (
                                <li key={perk} className="flex items-center gap-1.5">
                                    <CheckIcon className="size-4 text-success" aria-hidden />
                                    {perk}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
                <ExampleStatusCard />
            </div>
        </section>
    );
}

function WelcomeLine({ user }: { user: User }) {
    return (
        <span className="min-w-0 truncate">
            Welcome back, <span className="font-medium text-foreground">{user.name}</span> ·{' '}
            <span className="capitalize">{user.plan.key}</span> plan · {user.monitors_count} of {user.plan.max_monitors} monitors
        </span>
    );
}
