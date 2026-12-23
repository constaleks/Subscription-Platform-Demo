import { SectionHeading } from './SectionHeading';

const STEPS = [
    { title: 'Add a URL', text: 'Choose GET or HEAD, the status code you expect and how often to check it.' },
    { title: 'We check it around the clock', text: 'Every check is saved with its status code and response time.' },
    { title: 'Get alerted, keep users informed', text: 'An email when a site goes down and when it recovers, plus a public status page.' },
];

export function HowItWorks() {
    return (
        <section id="how-it-works" className="scroll-mt-14">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 pt-20 sm:pt-24">
                <SectionHeading eyebrow="How it works" title="Up and running in three steps" />
                <ol className="grid gap-4 md:grid-cols-3">
                    {STEPS.map(({ title, text }, index) => (
                        <li key={title} className="flex flex-col gap-3 rounded-xl bg-card p-6 ring-1 ring-foreground/10">
                            <span
                                className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-md shadow-primary/30"
                                aria-hidden>
                                {index + 1}
                            </span>
                            <h3 className="font-medium">{title}</h3>
                            <p className="text-sm text-muted-foreground">{text}</p>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}
