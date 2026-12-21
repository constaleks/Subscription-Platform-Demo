<?php

namespace App\Services;

use App\Models\Incident;
use App\Models\Monitor;
use App\Models\MonitorCheck;
use App\Support\Availability;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use LogicException;

/**
 * Uptime, response time and incidents of one or many monitors over the last N days:
 * totals, the same totals for the period before (to show the change), and a time series.
 * Read-only and computed on every call, like MonitorStats.
 */
class PerformanceStats
{
    /** Time series bucket sizes, smallest first: the first one giving at most MAX_BUCKETS points wins. */
    private const BUCKET_SECONDS = [3600, 3 * 3600, 6 * 3600, 12 * 3600, 86400, 2 * 86400, 3 * 86400, 7 * 86400];

    private const MAX_BUCKETS = 36;

    private const NO_CHECKS = ['checks_total' => 0, 'checks_failed' => 0, 'uptime_percent' => null, 'avg_response_ms' => null];

    /**
     * @param  Collection<int, Monitor>  $monitors
     */
    public function forMonitors(Collection $monitors, int $days, int $retentionDays, bool $perMonitor = false): array
    {
        $ids = $monitors->modelKeys();
        $to = now();
        $from = $to->copy()->subDays($days);
        // Compared only while the period before is still inside the plan's history
        $previousFrom = $days * 2 <= $retentionDays ? $from->copy()->subDays($days) : null;

        $incidents = Incident::query()
            ->whereIn('monitor_id', $ids)
            ->overlapping($previousFrom ?? $from, $to)
            ->get(['id', 'monitor_id', 'started_at', 'resolved_at']);

        return [
            'days' => $days,
            'from' => $from->toIso8601String(),
            'to' => $to->toIso8601String(),
            'current' => [
                ...$this->totals($ids, $from, $to),
                ...Availability::downtime($incidents, $from, $to),
            ],
            'previous' => $previousFrom ? [
                ...$this->totals($ids, $previousFrom, $from),
                ...Availability::downtime($incidents, $previousFrom, $from),
            ] : null,
            'series' => $this->series($ids, $from, $to),
            ...($perMonitor ? ['monitors' => $this->perMonitor($monitors, $from, $to)] : []),
        ];
    }

    /**
     * Totals per monitor in $count buckets of $size seconds from $from, which the caller aligns
     * (a status page uses UTC midnight or the hour). Buckets without checks are left out.
     *
     * @param  list<int>  $ids
     * @return array<int, array<int, array<string, mixed>>> monitor id => bucket index => totals
     */
    public function bucketsPerMonitor(array $ids, CarbonInterface $from, int $size, int $count): array
    {
        $bucket = $this->bucketExpression($from->getTimestamp(), $size);
        $to = $from->copy()->addSeconds($size * $count);

        return $this->aggregate($this->checks($ids, $from, $to)->addSelect('monitor_id')->selectRaw("{$bucket} AS bucket"))
            ->groupBy('monitor_id', 'bucket')
            ->get()
            ->groupBy(fn (object $row) => (int) $row->monitor_id)
            ->map(fn ($rows) => $rows
                ->keyBy(fn (object $row) => (int) $row->bucket)
                ->map(fn (object $row) => $this->summarize($row))
                ->all())
            ->all();
    }

    /** @param  list<int>  $ids */
    private function totals(array $ids, CarbonInterface $from, CarbonInterface $to): array
    {
        return $this->summarize($this->aggregate($this->checks($ids, $from, $to))->first());
    }

    /**
     * Fixed-size buckets aligned to the window start, so the last one ends now (no calendar
     * days, no time zones). Buckets without checks stay empty instead of pretending 0.
     *
     * @param  list<int>  $ids
     * @return list<array<string, mixed>>
     */
    private function series(array $ids, CarbonInterface $from, CarbonInterface $to): array
    {
        $span = $to->getTimestamp() - $from->getTimestamp();
        $size = collect(self::BUCKET_SECONDS)->first(
            fn (int $seconds) => $span / $seconds <= self::MAX_BUCKETS,
            self::BUCKET_SECONDS[array_key_last(self::BUCKET_SECONDS)],
        );
        $bucket = $this->bucketExpression($from->getTimestamp(), $size);

        $rows = $this->aggregate($this->checks($ids, $from, $to)->selectRaw("{$bucket} AS bucket"))
            ->groupBy('bucket')
            ->get()
            ->keyBy(fn (object $row) => (int) $row->bucket);

        return collect(range(0, (int) ceil($span / $size) - 1))
            ->map(fn (int $i) => [
                'from' => $from->copy()->addSeconds($i * $size)->toIso8601String(),
                ...($rows->has($i) ? $this->summarize($rows->get($i)) : self::NO_CHECKS),
            ])
            ->all();
    }

    /**
     * @param  Collection<int, Monitor>  $monitors
     * @return list<array<string, mixed>>
     */
    private function perMonitor(Collection $monitors, CarbonInterface $from, CarbonInterface $to): array
    {
        $rows = $this->aggregate($this->checks($monitors->modelKeys(), $from, $to)->addSelect('monitor_id'))
            ->groupBy('monitor_id')
            ->get()
            ->keyBy(fn (object $row) => (int) $row->monitor_id);

        return $monitors
            ->map(fn (Monitor $monitor) => [
                'id' => $monitor->id,
                'name' => $monitor->name,
                ...($rows->has($monitor->id) ? $this->summarize($rows->get($monitor->id)) : self::NO_CHECKS),
            ])
            ->values()
            ->all();
    }

    /** @param  list<int>  $ids */
    private function checks(array $ids, CarbonInterface $from, CarbonInterface $to): Builder
    {
        // Uses the (monitor_id, checked_at) index
        return MonitorCheck::query()
            ->whereIn('monitor_id', $ids)
            ->where('checked_at', '>=', $from)
            ->where('checked_at', '<', $to);
    }

    /** Plain SQL aggregates, so it works on both PostgreSQL and SQLite (tests). */
    private function aggregate(Builder $query): \Illuminate\Database\Query\Builder
    {
        return $query
            ->selectRaw('COUNT(*) AS total')
            ->selectRaw('SUM(CASE WHEN is_up THEN 1 ELSE 0 END) AS up')
            ->selectRaw('AVG(response_time_ms) AS avg_response_ms')
            ->toBase();
    }

    private function summarize(?object $row): array
    {
        $total = (int) ($row->total ?? 0);
        $up = (int) ($row->up ?? 0);

        return [
            'checks_total' => $total,
            'checks_failed' => $total - $up,
            'uptime_percent' => Availability::uptimePercent($up, $total),
            // AVG ignores checks without a response time (timeouts, DNS errors...)
            'avg_response_ms' => isset($row->avg_response_ms) ? (int) round((float) $row->avg_response_ms) : null,
        ];
    }

    /**
     * Index of the bucket a check falls into. The only database-specific SQL here;
     * both numbers are computed above, never user input.
     */
    private function bucketExpression(int $fromTimestamp, int $size): string
    {
        return match (MonitorCheck::query()->getConnection()->getDriverName()) {
            'pgsql' => "FLOOR((EXTRACT(EPOCH FROM checked_at) - {$fromTimestamp}) / {$size})",
            'sqlite' => "((CAST(strftime('%s', checked_at) AS INTEGER) - {$fromTimestamp}) / {$size})",
            default => throw new LogicException('Time buckets are only implemented for PostgreSQL and SQLite.'),
        };
    }
}
