import type { BillingInterval, SwitchPreview } from '@/types/models';
import { useEffect, useState } from 'react';
import { AlertTriangleIcon, Loader2Icon } from 'lucide-react';

import * as billingApi from '@/api/user/billing';
import { extractErrorMessage } from '@/features/user/monitor/useMonitors';
import { formatDate } from '../format';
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

interface SwitchIntervalDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    target: BillingInterval;
    onConfirm: (preview: SwitchPreview) => void;
}

export function SwitchIntervalDialog({ open, onOpenChange, target, onConfirm }: SwitchIntervalDialogProps) {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <SwitchPreviewBody target={target} onConfirm={onConfirm} />
            </AlertDialogContent>
        </AlertDialog>
    );
}

type PreviewState = { status: 'loading' } | { status: 'ready'; preview: SwitchPreview } | { status: 'error'; message: string };

function SwitchPreviewBody({ target, onConfirm }: Pick<SwitchIntervalDialogProps, 'target' | 'onConfirm'>) {
    const [state, setState] = useState<PreviewState>({ status: 'loading' });

    useEffect(() => {
        let cancelled = false;

        billingApi
            .previewSwitch(target)
            .then((preview) => !cancelled && setState({ status: 'ready', preview }))
            .catch((err) => !cancelled && setState({ status: 'error', message: extractErrorMessage(err) }));

        return () => {
            cancelled = true;
        };
    }, [target]);

    const preview = state.status === 'ready' ? state.preview : null;
    const resumes = preview?.resumes_subscription ?? false;

    return (
        <>
            <AlertDialogHeader>
                <AlertDialogTitle>Switch to {target} billing?</AlertDialogTitle>
                <AlertDialogDescription className="flex flex-col gap-3">
                    {state.status === 'loading' && (
                        <span className="flex items-center gap-2">
                            <Loader2Icon className="size-4 animate-spin" />
                            Calculating the exact amount…
                        </span>
                    )}

                    {state.status === 'error' && <span className="text-destructive">{state.message}</span>}

                    {preview && <PreviewText preview={preview} />}

                    {resumes && (
                        <span className="flex gap-2 rounded-lg bg-warning/10 p-3 text-foreground ring-1 ring-warning/25">
                            <AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-warning" />
                            <span>
                                Your subscription is cancelled. Switching will <strong>resume</strong> it, and it will renew automatically.
                            </span>
                        </span>
                    )}
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel className="cursor-pointer">Not now</AlertDialogCancel>
                <AlertDialogAction className="cursor-pointer" disabled={!preview} onClick={() => preview && onConfirm(preview)}>
                    {resumes ? 'Resume and switch' : `Switch to ${target}`}
                </AlertDialogAction>
            </AlertDialogFooter>
        </>
    );
}

function PreviewText({ preview }: { preview: SwitchPreview }) {
    if (preview.type === 'immediate') {
        return (
            <span>
                You'll be charged <strong className="text-foreground">{preview.formatted}</strong> today
                {preview.credit_formatted && (
                    <>
                        {' '}
                        ({preview.price_formatted} yearly, minus {preview.credit_formatted} credit for the unused part of your current
                        month)
                    </>
                )}
                . Your yearly period starts today.
            </span>
        );
    }

    return (
        <span>
            {preview.effective_at ? (
                <>
                    On <strong className="text-foreground">{formatDate(preview.effective_at)}</strong>
                </>
            ) : (
                'At the end of your current yearly period'
            )}{' '}
            your plan switches to monthly at <strong className="text-foreground">{preview.price_formatted}/month</strong>. Nothing is
            charged today, and you keep yearly until then.
        </span>
    );
}
