import { useState } from 'react';
import { GlobeIcon } from 'lucide-react';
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
        content = <div className="rounded-lg border p-6 text-center text-sm text-muted-foreground">Loading status page...</div>;
    } else if (error) {
        content = <div className="rounded-lg border p-6 text-center text-sm text-destructive">{error}</div>;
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
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
                <GlobeIcon className="size-8 text-muted-foreground" />
                <div>
                    <p className="font-medium">You don't have a status page yet</p>
                    <p className="text-sm text-muted-foreground">One page per account, on every plan.</p>
                </div>
                <Button className="cursor-pointer" onClick={() => setIsCreating(true)}>
                    Create status page
                </Button>
            </div>
        );
    }

    return (
        <UserLayout>
            <div className="@container/main flex flex-col gap-4 md:gap-6">
                <div>
                    <h1 className="text-lg font-semibold">Status page</h1>
                    <p className="text-sm text-muted-foreground">
                        A public page with the live status and uptime history of the monitors you pick. Visitors don't need an account.
                    </p>
                </div>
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
