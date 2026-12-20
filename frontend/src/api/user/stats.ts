import { api } from './client';
import type { Incident, MonitorCheck, PerformanceStats, StatsWindow } from '@/types/models';

interface DataResponse<T> {
    data: T;
}

interface PaginatedResponse<T> {
    data: T[];
    meta: { total: number };
}

interface CursorPaginatedResponse<T> {
    data: T[];
    meta: { next_cursor: string | null };
}

export interface IncidentPage {
    incidents: Incident[];
    total: number;
}

export interface CheckPage {
    checks: MonitorCheck[];
    nextCursor: string | null;
}

export async function fetchDashboard(days: number): Promise<PerformanceStats> {
    const { data } = await api.get<DataResponse<PerformanceStats>>('/api/v1/dashboard', { params: { days } });
    return data.data;
}

export async function fetchMonitorPerformance(id: number, days: number): Promise<PerformanceStats> {
    const { data } = await api.get<DataResponse<PerformanceStats>>(`/api/v1/monitors/${id}/performance`, { params: { days } });
    return data.data;
}

export async function fetchMonitorStats(id: number): Promise<StatsWindow[]> {
    const { data } = await api.get<DataResponse<StatsWindow[]>>(`/api/v1/monitors/${id}/stats`);
    return data.data;
}

/** All the user's monitors when monitorId is undefined */
export async function fetchIncidents(days: number, perPage: number, monitorId?: number): Promise<IncidentPage> {
    const url = monitorId === undefined ? '/api/v1/incidents' : `/api/v1/monitors/${monitorId}/incidents`;
    const { data } = await api.get<PaginatedResponse<Incident>>(url, { params: { days, per_page: perPage } });
    return { incidents: data.data, total: data.meta.total };
}

export async function fetchMonitorChecks(id: number, cursor?: string | null): Promise<CheckPage> {
    const { data } = await api.get<CursorPaginatedResponse<MonitorCheck>>(`/api/v1/monitors/${id}/checks`, {
        params: { per_page: 25, cursor: cursor ?? undefined },
    });
    return { checks: data.data, nextCursor: data.meta.next_cursor };
}
