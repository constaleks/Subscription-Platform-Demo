<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Http\Controllers\Concerns\ValidatesStatsRange;
use App\Models\Monitor;
use App\Http\Resources\MonitorIncidentResource;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

class MonitorIncidentController extends Controller
{
    use ValidatesStatsRange;

    public function index(Request $request, Monitor $monitor): AnonymousResourceCollection
    {
        Gate::authorize('view', $monitor);

        $days = $this->validatedDays($request);
        $data = $request->validate([
            'per_page' => ['sometimes', 'integer', 'between:1,50'],
        ]);

        $incidents = $monitor->incidents()
            ->when($days, fn ($query) => $query->overlapping(now()->subDays($days)))
            ->orderByDesc('started_at')
            ->orderByDesc('id')
            ->paginate($data['per_page'] ?? 20);

        return MonitorIncidentResource::collection($incidents);
    }
}
