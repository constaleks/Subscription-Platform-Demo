<?php

namespace App\Http\Controllers;

use App\Http\Requests\SaveStatusPageRequest;
use App\Http\Resources\StatusPageResource;
use App\Models\StatusPage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class StatusPageController extends Controller
{
    public function show(Request $request): StatusPageResource|JsonResponse
    {
        $page = $request->user()->statusPage;

        // Not having a page yet is a normal state for the settings screen, not an error
        return $page ? StatusPageResource::make($page->load('monitors')) : response()->json(['data' => null]);
    }

    public function store(SaveStatusPageRequest $request): JsonResponse
    {
        $page = DB::transaction(function () use ($request) {
            $page = $request->user()->statusPage()->create($request->pageAttributes());
            $page->monitors()->sync($request->monitorsToSync());

            return $page;
        });

        return StatusPageResource::make($page->load('monitors'))->response()->setStatusCode(201);
    }

    public function update(SaveStatusPageRequest $request): StatusPageResource
    {
        $page = $this->ownPage($request);

        DB::transaction(function () use ($page, $request) {
            $page->update($request->pageAttributes());
            $page->monitors()->sync($request->monitorsToSync());
        });

        Cache::forget($page->cacheKey());

        return StatusPageResource::make($page->load('monitors'));
    }

    public function destroy(Request $request): Response
    {
        $page = $this->ownPage($request);

        $page->delete();
        Cache::forget($page->cacheKey());

        return response()->noContent();
    }

    private function ownPage(Request $request): StatusPage
    {
        return $request->user()->statusPage ?? abort(404, "You don't have a status page yet.");
    }
}
