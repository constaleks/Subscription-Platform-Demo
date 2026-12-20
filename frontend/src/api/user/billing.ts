import { api } from './client';
import type { BillingInterval, SwitchPreview, User } from '@/types/models';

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

export async function previewSwitch(interval: BillingInterval): Promise<SwitchPreview> {
    const { data } = await api.get<SwitchPreview>('/api/v1/billing/switch-preview', { params: { interval } });
    return data;
}

export async function switchInterval(interval: BillingInterval, prorationDate?: number, confirmResume = false): Promise<User> {
    const { data } = await api.post<UserResponse>('/api/v1/billing/switch', {
        interval,
        proration_date: prorationDate,
        confirm_resume: confirmResume,
    });
    return data.data;
}

export async function cancelPendingSwitch(): Promise<User> {
    const { data } = await api.delete<UserResponse>('/api/v1/billing/switch');
    return data.data;
}
