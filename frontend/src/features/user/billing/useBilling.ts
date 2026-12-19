import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import * as billingApi from '@/api/user/billing';
import { useAuthStore } from '@/features/user/auth/authStore';
import { extractErrorMessage } from '@/features/user/monitor/useMonitors';
import type { BillingInterval } from '@/types/models';

export type BillingAction = 'checkout' | 'cancel' | 'resume' | 'portal';

/** Billing actions with one shared "busy" flag, so only one request runs at a time. */
export function useBillingActions() {
    const setUser = useAuthStore((s) => s.setUser);
    const [pending, setPending] = useState<BillingAction | null>(null);

    /** Stripe-hosted pages: stay "busy" until the browser has left the page. */
    const redirect = async (action: BillingAction, getUrl: () => Promise<string>): Promise<void> => {
        setPending(action);
        try {
            window.location.href = await getUrl();
        } catch (err) {
            toast.error(extractErrorMessage(err));
            setPending(null);
        }
    };

    const update = async (action: BillingAction, request: () => Promise<void>): Promise<void> => {
        setPending(action);
        try {
            await request();
        } catch (err) {
            toast.error(extractErrorMessage(err));
        } finally {
            setPending(null);
        }
    };

    return {
        pending,
        subscribe: (interval: BillingInterval) => redirect('checkout', () => billingApi.createCheckout(interval)),
        openPortal: () => redirect('portal', billingApi.createPortalSession),
        cancel: () =>
            update('cancel', async () => {
                setUser(await billingApi.cancelSubscription());
                toast.success('Subscription cancelled. You keep Pro until the end of the billing period.');
            }),
        resume: () =>
            update('resume', async () => {
                setUser(await billingApi.resumeSubscription());
                toast.success('Subscription resumed.');
            }),
    };
}

const CHECKOUT_TOAST = 'checkout-return';
const POLL_MS = 2000;
const POLL_TIMEOUT_MS = 30_000;

/**
 * Handles the redirect back from Stripe Checkout (?checkout=success|cancelled).
 *
 * Stripe redirects the browser before (or around the same time as) it sends the
 * customer.subscription.created webhook, so right after a successful payment the
 * user is usually still Free. We poll /me until the plan flips to Pro.
 *
 * Returns true while waiting for activation.
 */
export function useCheckoutReturn(): boolean {
    const [searchParams, setSearchParams] = useSearchParams();
    const fetchCurrentUser = useAuthStore((s) => s.fetchCurrentUser);
    const result = searchParams.get('checkout');

    // Read once on mount: the query param is removed right after
    const [activating, setActivating] = useState(() => result === 'success');

    useEffect(() => {
        if (!result) return;

        // Fixed toast id: StrictMode runs this twice in dev, the second call just updates the first toast
        if (result === 'success') {
            toast.loading('Payment received. Activating Pro…', { id: CHECKOUT_TOAST });
        } else if (result === 'cancelled') {
            toast('Checkout cancelled. You were not charged.', { id: CHECKOUT_TOAST });
        }

        // Drop the param so a reload doesn't show the toast again
        setSearchParams({}, { replace: true });
    }, [result, setSearchParams]);

    useEffect(() => {
        if (!activating) return;

        const startedAt = Date.now();
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout> | undefined;

        const tick = async () => {
            await fetchCurrentUser();
            if (cancelled) return;

            if (useAuthStore.getState().user?.plan.key === 'pro') {
                setActivating(false);
                toast.success("You're on Pro now.", { id: CHECKOUT_TOAST });
            } else if (Date.now() - startedAt >= POLL_TIMEOUT_MS) {
                setActivating(false);
                toast.warning('Payment received, but Pro is not active yet. Refresh the page in a minute.', { id: CHECKOUT_TOAST });
            } else {
                timer = setTimeout(tick, POLL_MS);
            }
        };

        timer = setTimeout(tick, 0);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [activating, fetchCurrentUser]);

    return activating;
}
