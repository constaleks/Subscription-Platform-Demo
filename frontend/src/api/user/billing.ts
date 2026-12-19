import { api } from './client';
import type { BillingInterval, User } from '@/types/models';

interface RedirectResponse {
    url: string;
}

interface UserResponse {
    data: User;
}

export async function createCheckout(interval: BillingInterval): Promise<string> {
    const { data } = await api.post<RedirectResponse>('/api/v1/billing/checkout', { interval });
    return data.url;
}

export async function cancelSubscription(): Promise<User> {
    const { data } = await api.post<UserResponse>('/api/v1/billing/cancel');
    return data.data;
}

export async function resumeSubscription(): Promise<User> {
    const { data } = await api.post<UserResponse>('/api/v1/billing/resume');
    return data.data;
}

export async function createPortalSession(): Promise<string> {
    const { data } = await api.post<RedirectResponse>('/api/v1/billing/portal');
    return data.url;
}
