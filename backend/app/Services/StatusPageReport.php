<?php

namespace App\Services;

use App\Enums\MonitorStatus;
use App\Models\Incident;
use App\Models\Monitor;
use App\Models\StatusPage;
use App\Support\Availability;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;

/**
 * Everything a public status page shows. Only public names, statuses, times and numbers
 * leave this class: no URLs, headers, error messages or database IDs.
 */
class StatusPageReport
{
    private const MAX_INCIDENTS = 20;

    public function __construct(private PerformanceStats $stats) {}

    public function build(StatusPage $page): array
    {
        $retention = $page->user->plan()->retentionDays();
        $now = now()->utc()->toImmutable();

        // A short history (Free: 3 days) gets hourly bars, so every plan shows a full strip
        [$bucket, $size, $count] = $retention <= 3
            ? ['hour', 3600, $retention * 24]
            : ['day', 86400, min($retention, 90)];

        $from = ($bucket === 'hour' ? $now->startOfHour() : $now->startOfDay())->subSeconds($size * ($count - 1));
        $incidentDays = min(7, $retention);
        $incidentsFrom = $now->subDays($incidentDays);

        $monitors = $page->monitors()->get(['monitors.id', 'monitors.name', 'monitors.status', 'monitors.is_active']);
        $ids = $monitors->modelKeys();
        $buckets = $this->stats->bucketsPerMonitor($ids, $from, $size, $count);
        $incidents = Incident::query()
            ->whereIn('monitor_id', $ids)
            ->overlapping($from->min($incidentsFrom))
            ->get(['id', 'monitor_id', 'started_at', 'resolved_at']);

        $names = $monitors->mapWithKeys(fn (Monitor $monitor) => [$monitor->id => $monitor->pivot->display_name ?? $monitor->name]);

        return [
            'title' => $page->title,
            'description' => $page->description,
            'is_published' => $page->is_published,
            'status' => $this->overallStatus($monitors),
            'generated_at' => $now->toIso8601String(),
            'window' => [
                'bucket' => $bucket,
                'from' => $from->toIso8601String(),
                'incident_days' => $incidentDays,
            ],
            'monitors' => $monitors->map(fn (Monitor $monitor) => [
                'name' => $names[$monitor->id],
                'status' => $monitor->is_active ? $monitor->status->value : 'paused',
                ...$this->history($buckets[$monitor->id] ?? [], $incidents->where('monitor_id', $monitor->id), $from, $size, $count, $now),
            ])->values()->all(),
            'incidents' => $this->recentIncidents($incidents, $names, $incidentsFrom),
        ];
    }

    /**
     * @param  array<int, array<string, mixed>>  $buckets  bucket index => check totals
     * @param  Collection<int, Incident>  $incidents
     */
    private function history(array $buckets, Collection $incidents, CarbonImmutable $from, int $size, int $count, CarbonImmutable $now): array
    {
        $bars = [];
        $total = 0;
        $up = 0;

        for ($i = 0; $i < $count; $i++) {
            $barFrom = $from->addSeconds($i * $size);
            // The current bar is still running: it ends now, not in the future
            $barTo = $barFrom->addSeconds($size)->min($now);
            $checks = $buckets[$i] ?? null;
            $downtime = Availability::downtime($incidents, $barFrom, $barTo)['downtime_seconds'];

            $total += $checks['checks_total'] ?? 0;
            $up += ($checks['checks_total'] ?? 0) - ($checks['checks_failed'] ?? 0);

            $bars[] = [
                'from' => $barFrom->toIso8601String(),
                'uptime_percent' => $checks['uptime_percent'] ?? null,
                'downtime_seconds' => $downtime,
                'level' => $this->level($downtime, $barTo->getTimestamp() - $barFrom->getTimestamp(), $checks !== null),
            ];
        }

        return ['uptime_percent' => Availability::uptimePercent($up, $total), 'bars' => $bars];
    }

    /** Colour from confirmed downtime (incidents), so a single failed check doesn't mark a bar */
    private function level(int $downtime, int $period, bool $hasChecks): string
    {
        if ($downtime > 0) {
            // Minor: still up at least 99% of the bar's period
            return $downtime * 100 <= $period ? 'minor' : 'major';
        }

        return $hasChecks ? 'operational' : 'no_data';
    }

    /** Paused monitors and ones without a first check don't count */
    private function overallStatus(Collection $monitors): string
    {
        $live = $monitors->filter(fn (Monitor $monitor) => $monitor->is_active && $monitor->status !== MonitorStatus::Pending);
        $down = $live->filter(fn (Monitor $monitor) => $monitor->status === MonitorStatus::Down)->count();

        return match (true) {
            $live->isEmpty() => 'no_data',
            $down === 0 => 'operational',
            $down === $live->count() => 'major_outage',
            default => 'partial_outage',
        };
    }

    /**
     * Ongoing first, then the latest. Public name and times only, never the cause.
     *
     * @param  Collection<int, Incident>  $incidents
     * @param  Collection<int, string>  $names
     */
    private function recentIncidents(Collection $incidents, Collection $names, CarbonImmutable $from): array
    {
        return $incidents
            ->filter(fn (Incident $incident) => $incident->resolved_at === null || $incident->resolved_at->gt($from))
            ->sortBy([
                fn (Incident $a, Incident $b) => ($a->resolved_at !== null) <=> ($b->resolved_at !== null),
                fn (Incident $a, Incident $b) => $b->started_at <=> $a->started_at,
            ])
            ->take(self::MAX_INCIDENTS)
            ->map(fn (Incident $incident) => [
                'monitor' => $names[$incident->monitor_id],
                'started_at' => $incident->started_at->toIso8601String(),
                'resolved_at' => $incident->resolved_at?->toIso8601String(),
            ])
            ->values()
            ->all();
    }
}
