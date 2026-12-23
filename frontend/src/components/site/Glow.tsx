import { cn } from '@/lib/utils';

const SHAPES = {
    top: 'bg-radial-[ellipse_80%_60%_at_50%_0%]',
    bottom: 'bg-radial-[ellipse_70%_90%_at_50%_100%]',
};

export function Glow({ at = 'top', className }: { at?: keyof typeof SHAPES; className?: string }) {
    return (
        <div
            aria-hidden
            className={cn(
                'pointer-events-none absolute inset-0 -z-10 from-primary/20 via-primary/5 to-transparent to-70%',
                SHAPES[at],
                className,
            )}
        />
    );
}
