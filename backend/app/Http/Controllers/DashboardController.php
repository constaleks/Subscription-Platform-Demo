<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ValidatesStatsRange;
use App\Services\PerformanceStats;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Performance of all the user's monitors together, plus a row per monitor. */
class DashboardController extends Controller
{
    use ValidatesStatsRange;

    public function __invoke(Request $request, PerformanceStats $stats): JsonResponse
    {
        $user = $request->user();
        $available = $this->availableDays($request);

        return response()->json([
            'data' => [
                'available_days' => $available,
                ...$stats->forMonitors(
                    $user->monitors()->orderBy('name')->get(['id', 'name']),
                    $this->validatedDays($request) ?? $available[0],
                    $user->plan()->retentionDays(),
                    perMonitor: true,
                ),
            ],
        ]);
    }
}
