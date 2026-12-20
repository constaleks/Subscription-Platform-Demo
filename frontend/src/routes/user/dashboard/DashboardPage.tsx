import { Link } from 'react-router-dom';
import { PlusIcon } from 'lucide-react';

import { UserLayout } from '@/components/layout/UserLayout';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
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
            <div className="@container/main flex flex-col gap-4 md:gap-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h1 className="text-lg font-semibold">Dashboard</h1>
                    {canCreate && !isLoading && monitors.length > 0 && (
                        <Button render={<Link to="/create" />} nativeButton={false}>
                            <PlusIcon />
                            New monitor
                        </Button>
                    )}
                </div>

                {error ? (
                    <div className="flex flex-col items-center gap-2 rounded-lg border p-6 text-center text-sm">
                        <p className="text-red-500">{error}</p>
                        <Button variant="outline" size="sm" onClick={reload}>
                            Try again
                        </Button>
                    </div>
                ) : isLoading ? (
                    <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">Loading dashboard...</div>
                ) : monitors.length === 0 ? (
                    <div className="grid grid-cols-1 gap-4 @3xl/main:grid-cols-2">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-xl">Create your first monitor</CardTitle>
                                <CardDescription>
                                    Add a URL and it will be checked on a schedule. You get an email when it goes down and when it recovers.
                                </CardDescription>
                            </CardHeader>
                            <CardFooter className="mt-auto max-h-[61px]">
                                <Button render={<Link to="/create" />} nativeButton={false}>
                                    <PlusIcon />
                                    New monitor
                                </Button>
                            </CardFooter>
                        </Card>
                        <PlanSummary user={user} />
                    </div>
                ) : (
                    <>
                        <section aria-labelledby="right-now" className="flex flex-col gap-4">
                            <h2 id="right-now" className="text-base font-semibold">
                                Right now
                            </h2>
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
