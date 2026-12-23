import { Link } from 'react-router-dom';
import { ActivityIcon, PlusIcon } from 'lucide-react';

import { UserLayout } from '@/components/layout/UserLayout';
import { Glow } from '@/components/site/Glow';
import { LiveBadge } from '@/components/site/LiveDot';
import { PageHeader } from '@/components/user/PageHeader';
import { ErrorPanel, LoadingPanel } from '@/components/user/StatePanel';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthStore } from '@/features/user/auth/authStore';
import { MonitorsTile } from '@/features/user/dashboard/components/MonitorsTile';
import { PlanSummary } from '@/features/user/dashboard/components/PlanSummary';
import { StatusTile } from '@/features/user/dashboard/components/StatusTile';
import { useMonitors } from '@/features/user/monitor/useMonitors';
import { PerformanceSection } from '@/features/user/performance/components/PerformanceSection';
import { TILE_GRID } from '@/features/user/performance/components/StatTile';

export function DashboardPage() {
    const user = useAuthStore((s) => s.user);
    // Live through Reverb: status changes show up here without a refetch
    const { monitors, isLoading, error, reload } = useMonitors();

    if (!user) return null;

    const canCreate = monitors.length < user.plan.max_monitors;

    return (
        <UserLayout>
            <div className="@container/main flex flex-col gap-6 md:gap-8">
                <PageHeader title="Dashboard" description="An overview of all your monitors.">
                    {canCreate && !isLoading && monitors.length > 0 && (
                        <Button className="shadow-md shadow-primary/25" render={<Link to="/create" />} nativeButton={false}>
                            <PlusIcon />
                            New monitor
                        </Button>
                    )}
                </PageHeader>

                {error ? (
                    <ErrorPanel
                        action={
                            <Button variant="outline" size="sm" className="cursor-pointer" onClick={reload}>
                                Try again
                            </Button>
                        }>
                        {error}
                    </ErrorPanel>
                ) : isLoading ? (
                    <LoadingPanel>Loading dashboard...</LoadingPanel>
                ) : monitors.length === 0 ? (
                    <div className="grid grid-cols-1 gap-4 @3xl/main:grid-cols-2">
                        <Card className="relative isolate">
                            <Glow />
                            <CardHeader>
                                <span className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-success ring-1 ring-primary/20">
                                    <ActivityIcon className="size-5" />
                                </span>
                                <CardTitle className="text-xl font-semibold">Create your first monitor</CardTitle>
                                <CardDescription>
                                    Add a URL and it will be checked on a schedule. You get an email when it goes down and when it recovers.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="mt-auto">
                                <Button className="shadow-lg shadow-primary/25" render={<Link to="/create" />} nativeButton={false}>
                                    <PlusIcon />
                                    New monitor
                                </Button>
                            </CardContent>
                        </Card>
                        <PlanSummary user={user} />
                    </div>
                ) : (
                    <>
                        <section aria-labelledby="right-now" className="flex flex-col gap-4">
                            <div className="flex items-center gap-3">
                                <h2 id="right-now" className="text-lg font-semibold tracking-tight">
                                    Right now
                                </h2>
                                {monitors.some((monitor) => monitor.is_active) && <LiveBadge />}
                            </div>
                            <div className={TILE_GRID}>
                                <MonitorsTile monitors={monitors} maxMonitors={user.plan.max_monitors} />
                                <StatusTile monitors={monitors} />
                                <PlanSummary user={user} className="@xl/main:col-span-2" />
                            </div>
                        </section>

                        <PerformanceSection />
                    </>
                )}
            </div>
        </UserLayout>
    );
}
