import { Link } from 'react-router-dom';
import { SearchXIcon } from 'lucide-react';

import { SiteLayout } from '@/components/layout/SiteLayout';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
    return (
        <SiteLayout>
            <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
                <SearchXIcon className="size-10 text-muted-foreground" aria-hidden />
                <div>
                    <h1 className="text-xl font-semibold">Page not found</h1>
                    <p className="text-sm text-muted-foreground">The address may be mistyped, or the page no longer exists.</p>
                </div>
                <Button render={<Link to="/" />} nativeButton={false}>
                    Back to home
                </Button>
            </div>
        </SiteLayout>
    );
}
