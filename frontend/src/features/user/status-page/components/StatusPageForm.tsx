import type { SaveStatusPagePayload } from '@/api/user/statusPage';
import type { Monitor, OwnStatusPage } from '@/types/models';

import { useState, type SubmitEvent } from 'react';
import { Loader2Icon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';

import { extractFieldErrors } from '@/lib/errors';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { MonitorPicker, type PickedMonitor } from './MonitorPicker';

interface StatusPageFormProps {
    page: OwnStatusPage | null;
    monitors: Monitor[];
    onSave: (payload: SaveStatusPagePayload) => Promise<void>;
    onCancel?: () => void;
    onDelete?: () => void;
}

export function StatusPageForm({ page, monitors, onSave, onCancel, onDelete }: StatusPageFormProps) {
    const [title, setTitle] = useState(page?.title ?? '');
    const [slug, setSlug] = useState(page?.slug ?? '');
    // A new page's address follows the title until edited; a saved address never changes by itself
    const [slugEdited, setSlugEdited] = useState(page !== null);
    const [description, setDescription] = useState(page?.description ?? '');
    const [isPublished, setIsPublished] = useState(page?.is_published ?? true);
    const [picked, setPicked] = useState<PickedMonitor[]>(
        () => page?.monitors.map((monitor) => ({ id: monitor.id, display_name: monitor.display_name ?? '' })) ?? [],
    );

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    const changeTitle = (value: string): void => {
        setTitle(value);
        if (!slugEdited) setSlug(slugify(value));
    };

    const handleSubmit = async (e: SubmitEvent<HTMLFormElement>): Promise<void> => {
        e.preventDefault();
        setIsSubmitting(true);
        setError(null);
        setFieldErrors({});

        try {
            await onSave({
                title: title.trim(),
                slug,
                description: description.trim() || null,
                is_published: isPublished,
                monitors: picked.map((item) => ({ id: item.id, display_name: item.display_name.trim() || null })),
            });
            toast.success(page ? 'Status page saved' : 'Status page created');
        } catch (err) {
            const { message, errors } = extractFieldErrors(err);
            setError(message);
            setFieldErrors(errors);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>{page ? 'Settings' : 'New status page'}</CardTitle>
                <CardDescription>Changes show up on the public page within a minute.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit}>
                    <FieldGroup>
                        <Field data-invalid={!!fieldErrors.title}>
                            <FieldLabel htmlFor="title">Title</FieldLabel>
                            <Input
                                id="title"
                                placeholder="Enter the title"
                                maxLength={100}
                                value={title}
                                onChange={(e) => changeTitle(e.target.value)}
                                aria-invalid={!!fieldErrors.title}
                                required
                            />
                            <FieldError>{fieldErrors.title}</FieldError>
                        </Field>

                        <Field data-invalid={!!fieldErrors.slug}>
                            <FieldLabel htmlFor="slug">URL address</FieldLabel>
                            <Input
                                id="slug"
                                placeholder="Enter the slug"
                                minLength={3}
                                maxLength={40}
                                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                                title="Lowercase letters and digits, separated by single dashes"
                                value={slug}
                                onChange={(e) => {
                                    setSlugEdited(true);
                                    setSlug(e.target.value.toLowerCase());
                                }}
                                aria-invalid={!!fieldErrors.slug}
                                required
                            />
                            <FieldDescription className="break-all">
                                {window.location.origin}/status/{slug || 'your-address'}
                            </FieldDescription>
                            <FieldError>{fieldErrors.slug}</FieldError>
                        </Field>

                        <Field data-invalid={!!fieldErrors.description}>
                            <FieldLabel htmlFor="description">Description</FieldLabel>
                            <Textarea
                                id="description"
                                placeholder="Optional. Shown under the title."
                                maxLength={500}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                aria-invalid={!!fieldErrors.description}
                            />
                            <FieldError>{fieldErrors.description}</FieldError>
                        </Field>

                        <Field orientation="horizontal">
                            <FieldContent>
                                <FieldLabel htmlFor="is_published">Published</FieldLabel>
                                <FieldDescription>
                                    Anyone with the link can see the page. While it's off, only you can preview it.
                                </FieldDescription>
                            </FieldContent>
                            <Switch className="cursor-pointer" id="is_published" checked={isPublished} onCheckedChange={setIsPublished} />
                        </Field>

                        <MonitorPicker monitors={monitors} picked={picked} onChange={setPicked} errors={fieldErrors} />

                        {error && <FieldDescription className="text-destructive">{error}</FieldDescription>}

                        <Field orientation="horizontal">
                            <Button type="submit" className="cursor-pointer" disabled={isSubmitting}>
                                {isSubmitting && <Loader2Icon className="animate-spin" />}
                                {page ? 'Save changes' : 'Create page'}
                            </Button>
                            {onCancel && (
                                <Button type="button" variant="ghost" className="cursor-pointer" onClick={onCancel}>
                                    Cancel
                                </Button>
                            )}
                            {onDelete && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    className="ml-auto cursor-pointer text-destructive hover:text-destructive"
                                    onClick={onDelete}>
                                    <Trash2Icon />
                                    Delete page
                                </Button>
                            )}
                        </Field>
                    </FieldGroup>
                </form>
            </CardContent>
        </Card>
    );
}

/** "Café Status!" → "cafe-status" */
function slugify(text: string): string {
    return text
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 40)
        .replace(/^-+|-+$/g, '');
}
