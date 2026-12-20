import { CircleCheckIcon, CircleXIcon, Loader2Icon } from 'lucide-react';

import type { MonitorCheck } from '@/types/models';
import { formatDateTime, formatMs } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface CheckHistoryProps {
    checks: MonitorCheck[];
    hasMore: boolean;
    isLoadingMore: boolean;
    onLoadMore: () => void;
}

export function CheckHistory({ checks, hasMore, isLoadingMore, onLoadMore }: CheckHistoryProps) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Recent checks</CardTitle>
                <CardDescription>Newest first. New checks appear here as they run.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
                {checks.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No checks yet.</p>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Time</TableHead>
                                <TableHead>Result</TableHead>
                                <TableHead className="text-right">HTTP</TableHead>
                                <TableHead className="text-right">Response</TableHead>
                                <TableHead>Error</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody className="tabular-nums">
                            {checks.map((check) => (
                                <TableRow key={check.id}>
                                    <TableCell>
                                        <time dateTime={check.checked_at} title={new Date(check.checked_at).toLocaleString()}>
                                            {formatDateTime(check.checked_at, { seconds: true })}
                                        </time>
                                    </TableCell>
                                    <TableCell>
                                        {check.is_up ? (
                                            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                                                <CircleCheckIcon className="size-4" />
                                                Up
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 text-destructive">
                                                <CircleXIcon className="size-4" />
                                                Down
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">{check.http_status_code ?? '—'}</TableCell>
                                    <TableCell className="text-right">{formatMs(check.response_time_ms)}</TableCell>
                                    <TableCell className="max-w-72 truncate text-muted-foreground" title={check.error_message ?? undefined}>
                                        {check.error_type_label ?? ''}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
                {hasMore && (
                    <Button
                        variant="outline"
                        size="sm"
                        className="cursor-pointer self-center"
                        disabled={isLoadingMore}
                        onClick={onLoadMore}>
                        {isLoadingMore && <Loader2Icon className="animate-spin" />}
                        Load more
                    </Button>
                )}
            </CardContent>
        </Card>
    );
}
