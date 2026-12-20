<?php

namespace App\Support;

/**
 * The stats ranges a plan can look at: 1, 7, 30 and 90 days, cut down to the plan's
 * retention (checks older than that are not shown). The retention itself is always
 * included, so a 3-day free plan gets [1, 3].
 */
final class StatsWindows
{
    private const DAYS = [1, 7, 30, 90];

    /** @return list<int> shortest first */
    public static function forRetention(int $retentionDays): array
    {
        return collect(self::DAYS)
            ->filter(fn (int $days) => $days < $retentionDays)
            ->push($retentionDays)
            ->values()
            ->all();
    }
}
