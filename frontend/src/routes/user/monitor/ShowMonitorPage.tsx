import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';

import { UserLayout } from '@/components/layout/UserLayout';
import { Button } from '@/components/ui/button';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { CheckHistory } from '@/features/user/monitor/components/CheckHistory';
import { MonitorHeader } from '@/features/user/monitor/components/MonitorHeader';
import { MonitorNowTiles } from '@/features/user/monitor/components/MonitorNowTiles';
import { useMonitorDetail } from '@/features/user/monitor/useMonitorDetail';
import { PerformanceSection } from '@/features/user/performance/components/PerformanceSection';

export function ShowMonitorPage() {
    const id = Number(useParams().id);

    return (
        <UserLayout>
            <div className="@container/main flex flex-col gap-4 md:gap-6">
                {Number.isInteger(id) && id > 0 ? <MonitorDetail key={id} id={id} /> : <NotFound message="This monitor does not exist." />}
            </div>
        </UserLayout>
    );
}

function MonitorDetail({ id }: { id: number }) {
    const navigate = useNavigate();
    const detail = useMonitorDetail(id);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const { monitor } = detail;

    if (detail.error) return <NotFound message={detail.error} />;
    if (!monitor) return <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">Loading monitor...</div>;

    const act = (request: () => Promise<void>, success: string) =>
        request().then(
            () => toast.success(success),
            (err: Error) => toast.error(err.message),
        );

    const remove = async (): Promise<void> => {
        setConfirmDelete(false);
        try {
            await detail.remove();
            toast.success(`"${monitor.name}" deleted`);
            navigate('/view');
        } catch (err) {
            toast.error((err as Error).message);
        }
    };

    return (
        <>
            <MonitorHeader
                monitor={monitor}
                isBusy={detail.isBusy}
                onPause={() => act(detail.pause, `"${monitor.name}" paused`)}
                onResume={() => act(detail.resume, `"${monitor.name}" started`)}
                onDelete={() => setConfirmDelete(true)}
            />

            <section aria-labelledby="monitor-now" className="flex flex-col gap-4">
                <h2 id="monitor-now" className="text-base font-semibold">
                    Right now
                </h2>
                <MonitorNowTiles monitor={monitor} latestCheck={detail.checks[0]} />
            </section>

            <PerformanceSection monitorId={id} />

            <CheckHistory
                checks={detail.checks}
                hasMore={detail.hasMoreChecks}
                isLoadingMore={detail.isLoadingMore}
                onLoadMore={() => detail.loadMore().catch((err: Error) => toast.error(err.message))}
            />

            <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete "{monitor.name}"?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This permanently deletes the monitor along with its check history and incidents. This can't be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="cursor-pointer">Cancel</AlertDialogCancel>
                        <AlertDialogAction className="cursor-pointer" variant="destructive" onClick={remove}>
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

function NotFound({ message }: { message: string }) {
    return (
        <div className="flex flex-col items-center gap-2 rounded-lg border p-6 text-center text-sm">
            <p className="text-red-500">{message}</p>
            <Button variant="outline" size="sm" render={<Link to="/view" />} nativeButton={false}>
                Back to monitors
            </Button>
        </div>
    );
}
