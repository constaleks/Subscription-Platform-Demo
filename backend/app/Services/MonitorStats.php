<?php

namespace App\Services;

use App\Models\Incident;
use App\Models\Monitor;
use App\Support\Availability;
use App\Support\StatsWindows;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

/**
 * Uptime, response time and downtime of a monitor over the last N days.
 * Read-only: computed from monitor_checks and incidents on every call.
 */
class MonitorStats
{
    /**
     * One entry per window the plan can look at (see StatsWindows), shortest first.
     *
     * @return list<array{days: int, from: string, checks_total: int, checks_up: int, uptime_percent: ?float, avg_response_ms: ?int, incidents: int, downtime_seconds: int}>
     */
    public function forMonitor(Monitor $monitor, int $retentionDays): array
    {
        $now = now();

        $windows = collect(StatsWindows::forRetention($retentionDays));

        // One query for all windows: every incident that overlaps the longest one
        $incidents = $this->incidentsSince($monitor, $now->copy()->subDays($windows->max()));

        return $windows
            ->map(function (int $days) use ($monitor, $now, $incidents) {
                $from = $now->copy()->subDays($days);

                return [
                    'days' => $days,
                    'from' => $from->toIso8601String(),
                    ...$this->checkStats($monitor, $from),
                    ...Availability::downtime($incidents, $from, $now),
                ];
            })
            ->all();
    }

    /** @return array{checks_total: int, checks_up: int, uptime_percent: ?float, avg_response_ms: ?int} */
    private function checkStats(Monitor $monitor, Carbon $from): array
    {
        // Plain SQL aggregates so it works on both PostgreSQL and SQLite (tests).
        // Uses the (monitor_id, checked_at) index.
        $row = $monitor->checks()
            ->where('checked_at', '>=', $from)
            ->selectRaw('COUNT(*) AS total')
            ->selectRaw('SUM(CASE WHEN is_up THEN 1 ELSE 0 END) AS up')
            ->selectRaw('AVG(response_time_ms) AS avg_response_ms')
            ->toBase()
            ->first();

        $total = (int) $row->total;
        $up = (int) $row->up;

        return [
            'checks_total' => $total,
            'checks_up' => $up,
            'uptime_percent' => Availability::uptimePercent($up, $total),
            // AVG ignores checks without a response time (timeouts, DNS errors...)
            'avg_response_ms' => $row->avg_response_ms !== null ? (int) round($row->avg_response_ms) : null,
        ];
    }

    /** @return Collection<int, Incident> */
    private function incidentsSince(Monitor $monitor, Carbon $from): Collection
    {
        return $monitor->incidents()
            ->overlapping($from)
            ->get(['id', 'started_at', 'resolved_at']);
    }
}
