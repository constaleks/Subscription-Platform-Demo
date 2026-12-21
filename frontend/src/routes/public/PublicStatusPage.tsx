import { useEffect, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SearchXIcon, TriangleAlertIcon, type LucideIcon } from 'lucide-react';

import type { PublicStatusPage as StatusPageData } from '@/types/models';
import { useSystemTheme } from '@/hooks/use-system-theme';
import { FullPageLoader } from '@/components/user/PageLoader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePublicStatusPage } from '@/features/public/status-page/usePublicStatusPage';
import { IncidentList } from '@/features/public/status-page/components/IncidentList';
import { Legend } from '@/features/public/status-page/components/Legend';
import { MonitorRow } from '@/features/public/status-page/components/MonitorRow';
import { OverallBanner } from '@/features/public/status-page/components/OverallBanner';

const APP_TITLE = 'Uptime Monitoring';

export function PublicStatusPage() {
    const { slug = '' } = useParams();
    useSystemTheme();

    // Keyed, so another address starts from a clean state
    return <StatusPageScreen key={slug} slug={slug} />;
}

function StatusPageScreen({ slug }: { slug: string }) {
    const { page, state, retry } = usePublicStatusPage(slug);
    const title = page?.title;

    useEffect(() => {
        if (!title) return;
        document.title = title;

        return () => {
            document.title = APP_TITLE;
        };
    }, [title]);

    if (state === 'loading') return <FullPageLoader />;

    let content;
    if (page) {
        content = <StatusPageContent page={page} />;
    } else if (state === 'not_found') {
        content = <Notice icon={SearchXIcon} title="Status page not found" text="This page doesn't exist or isn't published." />;
    } else {
        content = (
            <Notice icon={TriangleAlertIcon} title="Couldn't load this status page" text="Check your connection and try again.">
                <Button variant="outline" className="cursor-pointer" onClick={retry}>
                    Try again
                </Button>
            </Notice>
        );
    }

    return (
        <div className="flex min-h-svh flex-col">
            <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8 sm:py-12">{content}</main>
            <footer className="pb-8 text-center text-xs text-muted-foreground">Powered by {APP_TITLE}</footer>
        </div>
    );
}

function StatusPageContent({ page }: { page: StatusPageData }) {
    const { bucket } = page.window;

    return (
        <>
            {!page.is_published && (
                <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                    Draft preview: only you can see this page.{' '}
                    <Link to="/status-page" className="font-medium text-foreground underline underline-offset-4">
                        Publish it
                    </Link>{' '}
                    to share it.
                </p>
            )}

            <header className="flex flex-col gap-1">
                <h1 className="text-2xl font-semibold tracking-tight">{page.title}</h1>
                {page.description && <p className="whitespace-pre-line text-muted-foreground">{page.description}</p>}
            </header>

            <OverallBanner status={page.status} generatedAt={page.generated_at} />

            <Card>
                <CardHeader>
                    <CardTitle>
                        <h2>Uptime</h2>
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-5">
                    {page.monitors.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No services on this page yet.</p>
                    ) : (
                        <ul className="divide-y">
                            {page.monitors.map((monitor, index) => (
                                <MonitorRow key={index} monitor={monitor} bucket={bucket} />
                            ))}
                        </ul>
                    )}
                    <Legend bucket={bucket} />
                </CardContent>
            </Card>

            <IncidentList incidents={page.incidents} days={page.window.incident_days} />
        </>
    );
}

function Notice({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text: string; children?: ReactNode }) {
    return (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <Icon className="size-10 text-muted-foreground" aria-hidden />
            <div>
                <h1 className="text-lg font-semibold">{title}</h1>
                <p className="text-sm text-muted-foreground">{text}</p>
            </div>
            {children}
        </div>
    );
}
