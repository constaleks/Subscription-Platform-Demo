import type { Monitor } from '@/types/models';

import { Link } from 'react-router-dom';
import { ArrowDownIcon, ArrowUpIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldDescription, FieldError, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

export interface PickedMonitor {
    id: number;
    display_name: string;
}

interface MonitorPickerProps {
    monitors: Monitor[];
    picked: PickedMonitor[];
    onChange: (picked: PickedMonitor[]) => void;
    errors: Record<string, string>;
}

export function MonitorPicker({ monitors, picked, onChange, errors }: MonitorPickerProps) {
    const byId = new Map(monitors.map((monitor) => [monitor.id, monitor]));
    const pickedIds = new Set(picked.map((item) => item.id));
    const others = monitors.filter((monitor) => !pickedIds.has(monitor.id));
    const listError = errors.monitors ?? Object.entries(errors).find(([key]) => /^monitors\.\d+\.id$/.test(key))?.[1];

    const move = (index: number, offset: -1 | 1): void => {
        const next = [...picked];
        [next[index], next[index + offset]] = [next[index + offset], next[index]];
        onChange(next);
    };

    const rename = (id: number, displayName: string): void => {
        onChange(picked.map((item) => (item.id === id ? { ...item, display_name: displayName } : item)));
    };

    return (
        <FieldSet>
            <FieldLegend variant="label">Monitors</FieldLegend>
            <FieldDescription>
                Visitors see the public name and status, never the URL. Leave the public name empty to show the monitor's own name.
            </FieldDescription>

            {monitors.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                    You don't have any monitors yet.{' '}
                    <Link to="/create" className="font-medium text-foreground underline underline-offset-4">
                        Create one
                    </Link>{' '}
                    first.
                </p>
            ) : (
                <ul className="divide-y rounded-lg border">
                    {picked.map((item, index) => {
                        const monitor = byId.get(item.id);
                        if (!monitor) return null;
                        const nameError = errors[`monitors.${index}.display_name`];

                        return (
                            <li key={item.id} className="flex items-start gap-3 p-3">
                                <Checkbox
                                    className="mt-1"
                                    checked
                                    onCheckedChange={() => onChange(picked.filter((other) => other.id !== item.id))}
                                    aria-label={`Show ${monitor.name} on the page`}
                                />
                                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                                    <span className="truncate text-sm font-medium">{monitor.name}</span>
                                    <Input
                                        value={item.display_name}
                                        placeholder={monitor.name}
                                        maxLength={100}
                                        aria-label={`Public name for ${monitor.name}`}
                                        aria-invalid={!!nameError}
                                        onChange={(e) => rename(item.id, e.target.value)}
                                    />
                                    <FieldError>{nameError}</FieldError>
                                </div>
                                <div className="flex shrink-0 gap-0.5">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        className="cursor-pointer"
                                        disabled={index === 0}
                                        onClick={() => move(index, -1)}
                                        aria-label={`Move ${monitor.name} up`}>
                                        <ArrowUpIcon />
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        className="cursor-pointer"
                                        disabled={index === picked.length - 1}
                                        onClick={() => move(index, 1)}
                                        aria-label={`Move ${monitor.name} down`}>
                                        <ArrowDownIcon />
                                    </Button>
                                </div>
                            </li>
                        );
                    })}
                    {others.map((monitor) => (
                        <li key={monitor.id}>
                            <label className="flex cursor-pointer items-center gap-3 p-3">
                                <Checkbox
                                    checked={false}
                                    onCheckedChange={() => onChange([...picked, { id: monitor.id, display_name: '' }])}
                                />
                                <span className="flex min-w-0 flex-col">
                                    <span className="truncate text-sm">{monitor.name}</span>
                                    <span className="truncate text-xs text-muted-foreground">{monitor.url}</span>
                                </span>
                            </label>
                        </li>
                    ))}
                </ul>
            )}
            <FieldError>{listError}</FieldError>
        </FieldSet>
    );
}
