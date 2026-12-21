import { api } from '@/api/user/client';
import type { PublicStatusPage } from '@/types/models';

/** No login needed; the session cookie only matters when the owner previews a draft */
export async function fetchPublicStatusPage(slug: string): Promise<PublicStatusPage> {
    const { data } = await api.get<{ data: PublicStatusPage }>(`/api/v1/public/status-pages/${encodeURIComponent(slug)}`);
    return data.data;
}
