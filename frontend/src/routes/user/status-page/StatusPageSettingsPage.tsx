import { useState } from 'react';
import { GlobeIcon } from 'lucide-react';
import { toast } from 'sonner';

import { UserLayout } from '@/components/layout/UserLayout';
import { PageHeader } from '@/components/user/PageHeader';
import { ErrorPanel, LoadingPanel } from '@/components/user/StatePanel';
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
import { extractErrorMessage } from '@/features/user/monitor/useMonitors';
import { PublicLinkCard } from '@/features/user/status-page/components/PublicLinkCard';
import { StatusPageForm } from '@/features/user/status-page/components/StatusPageForm';
import { useStatusPage } from '@/features/user/status-page/useStatusPage';

export function StatusPageSettingsPage() {
    const { page, monitors, isLoading, error, save, remove } = useStatusPage();
    const [isCreating, setIsCreating] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);

    const handleDelete = async (): Promise<void> => {
        setConfirmDelete(false);
        try {
            await remove();
            setIsCreating(false);
            toast.success('Status page deleted');
        } catch (err) {
            toast.error(extractErrorMessage(err));
        }
    };

    let content;
    if (isLoading) {
        content = <LoadingPanel>Loading status page...</LoadingPanel>;
    } else if (error) {
        content = <ErrorPanel>{error}</ErrorPanel>;
    } else if (page || isCreating) {
        content = (
            <>
                {page && <PublicLinkCard page={page} />}
                <StatusPageForm
                    key={page ? 'edit' : 'create'}
                    page={page}
                    monitors={monitors}
                    onSave={save}
                    onCancel={page ? undefined : () => setIsCreating(false)}
                    onDelete={page ? () => setConfirmDelete(true) : undefined}
                />
            </>
        );
    } else {
        content = (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed p-10 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-success ring-1 ring-primary/20">
                    <GlobeIcon className="size-6" />
                </span>
                <div className="flex flex-col gap-1">
                    <p className="font-medium">You don't have a status page yet</p>
                    <p className="text-sm text-muted-foreground">One page per account, on every plan.</p>
                </div>
                <Button className="cursor-pointer shadow-lg shadow-primary/25" onClick={() => setIsCreating(true)}>
                    Create status page
                </Button>
            </div>
        );
    }

    return (
        <UserLayout>
            <div className="@container/main flex max-w-3xl flex-col gap-6 md:gap-8">
                <PageHeader
                    title="Status page"
                    description="A public page with the live status and uptime history of the monitors you pick. Visitors don't need an account."
                />
                {content}
            </div>

            <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete your status page?</AlertDialogTitle>
                        <AlertDialogDescription>
                            The public link stops working right away. Your monitors and their history are not affected.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="cursor-pointer">Keep page</AlertDialogCancel>
                        <AlertDialogAction className="cursor-pointer" variant="destructive" onClick={handleDelete}>
                            Delete page
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </UserLayout>
    );
}
