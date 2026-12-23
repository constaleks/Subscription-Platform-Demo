import type { BillingInterval } from '@/types/models';
import type { ReactNode } from 'react';

import { SegmentedControl } from '@/components/site/SegmentedControl';

// €90 a year instead of 12 × €9
const INTERVALS: Array<{ value: BillingInterval; label: ReactNode }> = [
    { value: 'monthly', label: 'Monthly' },
    {
        value: 'yearly',
        label: (
            <>
                Yearly
                <span className="rounded-full bg-primary px-1.5 text-xs leading-5 font-semibold text-primary-foreground">
                    2 months free
                </span>
            </>
        ),
    },
];

export function IntervalToggle({ value, onChange }: { value: BillingInterval; onChange: (value: BillingInterval) => void }) {
    return <SegmentedControl label="Billing interval" options={INTERVALS} value={value} onChange={onChange} />;
}
