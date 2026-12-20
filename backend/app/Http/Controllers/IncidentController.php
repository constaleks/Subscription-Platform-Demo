<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ValidatesStatsRange;
use App\Http\Resources\MonitorIncidentResource;
use App\Models\Incident;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/** Incidents across all the user's monitors, ongoing first, then newest. */
class IncidentController extends Controller
{
    use ValidatesStatsRange;

    public function index(Request $request): AnonymousResourceCollection
    {
        $days = $this->validatedDays($request);
        $data = $request->validate([
            'per_page' => ['sometimes', 'integer', 'between:1,50'],
        ]);

        $incidents = Incident::query()
            ->whereIn('monitor_id', $request->user()->monitors()->select('id'))
            // Same rule as the incident count in the stats, so the list and the numbers agree
            ->when($days, fn ($query) => $query->overlapping(now()->subDays($days)))
            ->with('monitor:id,name')
            ->orderByRaw('CASE WHEN resolved_at IS NULL THEN 0 ELSE 1 END')
            ->orderByDesc('started_at')
            ->orderByDesc('id')
            ->paginate($data['per_page'] ?? 20);

        return MonitorIncidentResource::collection($incidents);
    }
}
