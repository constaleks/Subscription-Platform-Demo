const FACTS = [
    { label: 'Check interval', value: '5 min', caption: 'on Pro, 15 min on Free' },
    { label: 'History', value: '90 days', caption: 'on Pro, 3 days on Free' },
    { label: 'Monitors', value: '50', caption: 'on Pro, 3 on Free' },
    { label: 'Alerts', value: '24/7', caption: 'email on downtime and recovery' },
];

export function KeyNumbers() {
    return (
        <section aria-label="Key numbers" className="mx-auto w-full max-w-6xl px-4">
            <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {FACTS.map(({ label, value, caption }) => (
                    <div key={label} className="flex flex-col gap-1 rounded-xl bg-card p-5 ring-1 ring-foreground/10">
                        <dt className="text-xs font-medium tracking-wider text-muted-foreground uppercase">{label}</dt>
                        <dd className="text-3xl font-semibold tracking-tight">{value}</dd>
                        <dd className="text-sm text-muted-foreground">{caption}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
