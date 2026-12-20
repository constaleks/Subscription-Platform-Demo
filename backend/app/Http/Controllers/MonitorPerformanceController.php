<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ValidatesStatsRange;
use App\Models\Monitor;
use App\Services\PerformanceStats;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class MonitorPerformanceController extends Controller
{
    use ValidatesStatsRange;

    public function __invoke(Request $request, Monitor $monitor, PerformanceStats $stats): JsonResponse
    {
        Gate::authorize('view', $monitor);

        $available = $this->availableDays($request);

        return response()->json([
            'data' => [
                'available_days' => $available,
                ...$stats->forMonitors(
                    $monitor->newCollection([$monitor]),
                    $this->validatedDays($request) ?? $available[0],
                    $request->user()->plan()->retentionDays(),
                ),
            ],
        ]);
    }
}
