import type { OwnStatusPage } from '@/types/models';

import { CopyIcon, ExternalLinkIcon } from 'lucide-react';
import { toast } from 'sonner';
import { StatusBadge } from '@/components/user/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function PublicLinkCard({ page }: { page: OwnStatusPage }) {
    const url = `${window.location.origin}/status/${page.slug}`;

    const copy = async (): Promise<void> => {
        try {
            await navigator.clipboard.writeText(url);
            toast.success('Link copied');
        } catch {
            toast.error("Couldn't copy the link. Select it and copy it manually.");
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Public link</CardTitle>
                <CardDescription>
                    {page.is_published
                        ? 'Anyone with this link can see your status page.'
                        : 'Draft: only you can see the page until you publish it.'}
                </CardDescription>
                <CardAction>
                    <StatusBadge tone={page.is_published ? 'success' : 'warning'}>{page.is_published ? 'Published' : 'Draft'}</StatusBadge>
                </CardAction>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded-md bg-muted px-2.5 py-1.5 text-sm">{url}</code>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="cursor-pointer" onClick={copy}>
                        <CopyIcon />
                        Copy
                    </Button>
                    <Button variant="outline" size="sm" render={<a href={url} target="_blank" rel="noreferrer" />} nativeButton={false}>
                        <ExternalLinkIcon />
                        Open
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
