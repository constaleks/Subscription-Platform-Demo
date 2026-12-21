<?php

namespace App\Http\Controllers;

use App\Models\StatusPage;
use App\Services\StatusPageReport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class PublicStatusPageController extends Controller
{
    public function __invoke(Request $request, string $slug, StatusPageReport $report): JsonResponse
    {
        $page = StatusPage::query()->where('slug', $slug)->first();

        // A draft is visible to its owner only, and never cached
        if ($page && ! $page->is_published && $request->user('sanctum')?->id === $page->user_id) {
            return response()->json(['data' => $report->build($page)]);
        }

        abort_unless($page?->is_published, 404, 'Status page not found.');

        // Fresh for 30s; up to 60s old while a single request rebuilds it in the background
        $data = Cache::flexible($page->cacheKey(), [30, 60], fn () => $report->build($page));

        return response()->json(['data' => $data]);
    }
}
