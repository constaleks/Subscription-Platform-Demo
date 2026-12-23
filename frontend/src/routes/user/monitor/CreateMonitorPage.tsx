import { UserLayout } from '@/components/layout/UserLayout';
import { PageHeader } from '@/components/user/PageHeader';
import { MonitorForm } from '@/features/user/monitor/components/MonitorForm';

export function CreateMonitorPage() {
    return (
        <UserLayout>
            <div className="@container/main flex max-w-3xl flex-col gap-6 md:gap-8">
                <PageHeader title="Create new monitor" />
                <MonitorForm />
            </div>
        </UserLayout>
    );
}
