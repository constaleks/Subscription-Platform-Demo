import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { UserLayout } from '@/components/layout/UserLayout';
import { PageHeader } from '@/components/user/PageHeader';
import { ErrorPanel, LoadingPanel } from '@/components/user/StatePanel';
import { MonitorForm } from '@/features/user/monitor/components/MonitorForm';
import { extractErrorMessage } from '@/features/user/monitor/useMonitors';
import { fetchMonitor } from '@/api/user/monitor';
import type { Monitor } from '@/types/models';
import { Button } from '@/components/ui/button';

interface LoadResult {
    id: string;
    monitor?: Monitor;
    error?: string;
}

export function EditMonitorPage() {
    const { id } = useParams();
    const [result, setResult] = useState<LoadResult | null>(null);

    useEffect(() => {
        let ignore = false;

        fetchMonitor(Number(id)).then(
            (monitor) => !ignore && setResult({ id: id!, monitor }),
            (err) => !ignore && setResult({ id: id!, error: extractErrorMessage(err) }),
        );

        return () => {
            ignore = true;
        };
    }, [id]);

    const { monitor, error }: Partial<LoadResult> = result && result.id === id ? result : {};

    return (
        <UserLayout>
            <div className="@container/main flex max-w-3xl flex-col gap-6 md:gap-8">
                <PageHeader title="Edit monitor" />
                {error ? (
                    <ErrorPanel
                        action={
                            <Button variant="outline" size="sm" render={<Link to="/view" />} nativeButton={false}>
                                Back to monitors
                            </Button>
                        }>
                        {error}
                    </ErrorPanel>
                ) : monitor ? (
                    <MonitorForm key={monitor.id} monitor={monitor} />
                ) : (
                    <LoadingPanel>Loading monitor...</LoadingPanel>
                )}
            </div>
        </UserLayout>
    );
}
