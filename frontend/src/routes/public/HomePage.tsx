import { SiteLayout } from '@/components/layout/SiteLayout';
import { Features } from '@/features/public/home/components/Features';
import { Hero } from '@/features/public/home/components/Hero';
import { Pricing } from '@/features/public/home/components/Pricing';

export function HomePage() {
    return (
        <SiteLayout>
            <Hero />
            <Features />
            <Pricing />
        </SiteLayout>
    );
}
