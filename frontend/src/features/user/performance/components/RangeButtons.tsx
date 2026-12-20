import { Button } from '@/components/ui/button';

interface RangeButtonsProps {
    options: number[];
    value: number;
    onChange: (days: number) => void;
}

export function RangeButtons({ options, value, onChange }: RangeButtonsProps) {
    return (
        <div className="flex items-center gap-1 rounded-lg border p-1" role="group" aria-label="Time range">
            {options.map((days) => (
                <Button
                    key={days}
                    size="sm"
                    variant={value === days ? 'default' : 'ghost'}
                    className="cursor-pointer"
                    aria-pressed={value === days}
                    onClick={() => onChange(days)}>
                    {days === 1 ? '24h' : `${days}d`}
                </Button>
            ))}
        </div>
    );
}
