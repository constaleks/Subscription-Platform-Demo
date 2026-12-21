import { api } from './client';
import type { OwnStatusPage } from '@/types/models';

export interface SaveStatusPagePayload {
    title: string;
    slug: string;
    description: string | null;
    is_published: boolean;
    monitors: Array<{ id: number; display_name: string | null }>;
}

interface StatusPageResponse {
    data: OwnStatusPage;
}

/** null until the user creates their page */
export async function fetchStatusPage(): Promise<OwnStatusPage | null> {
    const { data } = await api.get<{ data: OwnStatusPage | null }>('/api/v1/status-page');
    return data.data;
}

export async function createStatusPage(payload: SaveStatusPagePayload): Promise<OwnStatusPage> {
    const { data } = await api.post<StatusPageResponse>('/api/v1/status-page', payload);
    return data.data;
}

export async function updateStatusPage(payload: SaveStatusPagePayload): Promise<OwnStatusPage> {
    const { data } = await api.put<StatusPageResponse>('/api/v1/status-page', payload);
    return data.data;
}

export async function deleteStatusPage(): Promise<void> {
    await api.delete('/api/v1/status-page');
}
