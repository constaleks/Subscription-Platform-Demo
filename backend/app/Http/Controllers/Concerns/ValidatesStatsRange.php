<?php

namespace App\Http\Controllers\Concerns;

use App\Support\StatsWindows;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

trait ValidatesStatsRange
{
    /** @return list<int> */
    protected function availableDays(Request $request): array
    {
        return StatsWindows::forRetention($request->user()->plan()->retentionDays());
    }

    /** ?days= must be one of the ranges the user's plan can look at. null when absent. */
    protected function validatedDays(Request $request): ?int
    {
        $data = $request->validate([
            'days' => ['sometimes', 'integer', Rule::in($this->availableDays($request))],
        ]);

        return isset($data['days']) ? (int) $data['days'] : null;
    }
}
