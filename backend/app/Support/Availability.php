<?php

namespace App\Support;

use App\Models\Incident;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;

/** The uptime and downtime arithmetic shared by every stats endpoint. */
final class Availability
{
    /**
     * null instead of 0 or 100 when nothing was checked: "no data" is not "down".
     * Floored, not rounded, so a single failure never shows as 100%.
     */
    public static function uptimePercent(int $up, int $total): ?float
    {
        return $total > 0 ? floor($up / $total * 10000) / 100 : null;
    }

    /**
     * Incidents ongoing at some point in [$from, $to), clipped to it: an outage that
     * began before the window only counts from its start, an open one until $to.
     *
     * @param  Collection<int, Incident>  $incidents
     * @return array{incidents: int, downtime_seconds: int}
     */
    public static function downtime(Collection $incidents, CarbonInterface $from, CarbonInterface $to): array
    {
        $inWindow = $incidents->filter(
            fn (Incident $incident) => $incident->started_at->lt($to) && ($incident->resolved_at ?? $to)->gt($from)
        );

        $seconds = $inWindow->sum(function (Incident $incident) use ($from, $to) {
            $start = max($incident->started_at->getTimestamp(), $from->getTimestamp());
            $end = min(($incident->resolved_at ?? $to)->getTimestamp(), $to->getTimestamp());

            return max(0, $end - $start);
        });

        return [
            'incidents' => $inWindow->count(),
            'downtime_seconds' => (int) $seconds,
        ];
    }
}
