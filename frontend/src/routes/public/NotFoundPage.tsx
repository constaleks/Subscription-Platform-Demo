import { Link } from 'react-router-dom';

import { SiteLayout } from '@/components/layout/SiteLayout';
import { Glow } from '@/components/site/Glow';
import { GradientText } from '@/components/site/GradientText';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
    return (
        <SiteLayout>
            <div className="relative isolate flex flex-1 flex-col items-center justify-center gap-6 px-4 py-24 text-center">
                <Glow />
                <GradientText className="text-8xl font-bold tracking-tighter sm:text-9xl">404</GradientText>
                <div className="flex flex-col gap-2">
                    <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
                    <p className="text-muted-foreground">The address may be mistyped, or the page no longer exists.</p>
                </div>
                <Button size="lg" className="h-10 px-4 shadow-lg shadow-primary/25" render={<Link to="/" />} nativeButton={false}>
                    Back to home
                </Button>
            </div>
        </SiteLayout>
    );
}
