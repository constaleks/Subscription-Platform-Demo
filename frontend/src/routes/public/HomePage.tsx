import { SiteLayout } from '@/components/layout/SiteLayout';
import { ClosingCta } from '@/features/public/home/components/ClosingCta';
import { Features } from '@/features/public/home/components/Features';
import { Hero } from '@/features/public/home/components/Hero';
import { HowItWorks } from '@/features/public/home/components/HowItWorks';
import { KeyNumbers } from '@/features/public/home/components/KeyNumbers';
import { Pricing } from '@/features/public/home/components/Pricing';

export function HomePage() {
    return (
        <SiteLayout>
            <Hero />
            <KeyNumbers />
            <Features />
            <HowItWorks />
            <Pricing />
            <ClosingCta />
        </SiteLayout>
    );
}
