import { ActivityIcon, BellRingIcon, ChartLineIcon, GlobeIcon, HistoryIcon, RadarIcon, type LucideIcon } from 'lucide-react';

import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const FEATURES: Array<{ icon: LucideIcon; title: string; text: string }> = [
    { icon: RadarIcon, title: 'HTTP checks', text: 'GET or HEAD requests with an expected status code, custom headers and a timeout.' },
    { icon: BellRingIcon, title: 'Downtime alerts', text: 'An email when a site goes down, and another one when it recovers.' },
    { icon: ActivityIcon, title: 'Live dashboard', text: 'Statuses and checks update in real time, no reload needed.' },
    { icon: GlobeIcon, title: 'Public status page', text: 'Share uptime bars and recent incidents with your users.' },
    { icon: ChartLineIcon, title: 'Response times', text: 'Charts for every monitor and for your whole account.' },
    { icon: HistoryIcon, title: 'Incident history', text: 'Every outage with its start, duration and cause, up to 90 days back.' },
];

export function Features() {
    return (
        <section id="features" className="scroll-mt-14 border-t bg-muted/40">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-16 sm:py-20">
                <div className="mx-auto max-w-2xl text-center">
                    <h2 className="text-3xl font-semibold tracking-tight">Everything you need to watch your sites</h2>
                    <p className="mt-2 text-muted-foreground">
                        Add a URL, pick how often to check it, and we'll tell you when something breaks.
                    </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {FEATURES.map(({ icon: Icon, title, text }) => (
                        <Card key={title}>
                            <CardHeader>
                                <div className="mb-2 flex size-9 items-center justify-center rounded-lg bg-muted">
                                    <Icon className="size-5" aria-hidden />
                                </div>
                                <CardTitle>{title}</CardTitle>
                                <CardDescription>{text}</CardDescription>
                            </CardHeader>
                        </Card>
                    ))}
                </div>
            </div>
        </section>
    );
}
