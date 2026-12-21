<?php

namespace Tests\Feature\StatusPages;

use App\Enums\ErrorType;
use App\Enums\MonitorStatus;
use App\Enums\PauseReason;
use App\Models\Incident;
use App\Models\Monitor;
use App\Models\MonitorCheck;
use App\Models\StatusPage;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/**
 * The clock is frozen at 15:30 UTC, so bar boundaries are predictable.
 * The owner is on the free plan (3 days of history) unless a test makes them Pro.
 */
class PublicStatusPageTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private StatusPage $page;

    private Monitor $api;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo(CarbonImmutable::parse('2026-12-20 15:30:00', 'UTC'));

        $this->owner = User::factory()->create();
        $this->page = StatusPage::factory()->for($this->owner)->create(['slug' => 'acme', 'title' => 'Acme status']);
        $this->api = $this->addToPage(Monitor::factory()->for($this->owner)->create(['name' => 'API', 'status' => MonitorStatus::Up]), 'Public API');
    }

    private function addToPage(Monitor $monitor, ?string $displayName = null): Monitor
    {
        $this->page->monitors()->attach($monitor->id, [
            'display_name' => $displayName,
            'position' => $this->page->monitors()->count(),
        ]);

        return $monitor;
    }

    private function makePro(): void
    {
        $this->owner->subscriptions()->create([
            'type' => 'default',
            'stripe_id' => 'sub_test',
            'stripe_status' => 'active',
            'stripe_price' => 'price_test',
            'quantity' => 1,
        ]);
    }

    private function check(Monitor $monitor, bool $isUp, string $at): void
    {
        MonitorCheck::create([
            'monitor_id' => $monitor->id,
            'is_up' => $isUp,
            'http_status_code' => $isUp ? 200 : null,
            'response_time_ms' => 100,
            'checked_at' => CarbonImmutable::parse($at, 'UTC'),
        ]);
    }

    private function incident(Monitor $monitor, string $start, ?string $end = null): void
    {
        Incident::create([
            'monitor_id' => $monitor->id,
            'started_at' => CarbonImmutable::parse($start, 'UTC'),
            'resolved_at' => $end ? CarbonImmutable::parse($end, 'UTC') : null,
            'error_type' => ErrorType::Timeout,
            'error_message' => 'cURL error 28 on internal-db.acme.local',
        ]);
    }

    private function fetch(): TestResponse
    {
        Cache::forget($this->page->cacheKey());

        return $this->getJson('/api/v1/public/status-pages/acme');
    }

    public function test_published_page_is_public_without_private_details(): void
    {
        $this->incident($this->api, '2026-12-20 14:00', '2026-12-20 14:10');

        $response = $this->fetch()
            ->assertOk()
            ->assertJsonPath('data.title', 'Acme status')
            ->assertJsonPath('data.is_published', true)
            ->assertJsonPath('data.monitors.0.name', 'Public API')
            ->assertJsonPath('data.incidents.0.monitor', 'Public API');

        $json = $response->getContent();
        $this->assertStringNotContainsString($this->api->url, $json);
        $this->assertStringNotContainsString('internal-db', $json);
        $response->assertJsonMissingPath('data.monitors.0.id');
        $response->assertJsonMissingPath('data.incidents.0.error_type');
    }

    public function test_unknown_and_draft_pages_are_not_found(): void
    {
        $this->getJson('/api/v1/public/status-pages/nope')->assertNotFound();

        $this->page->update(['is_published' => false]);
        $this->fetch()->assertNotFound();

        $this->actingAs(User::factory()->create());
        $this->fetch()->assertNotFound();
    }

    public function test_owner_can_preview_a_draft(): void
    {
        $this->page->update(['is_published' => false]);

        $this->actingAs($this->owner);
        $this->fetch()->assertOk()->assertJsonPath('data.is_published', false);
        $this->assertFalse(Cache::has($this->page->cacheKey()));
    }

    public function test_free_plan_shows_72_hourly_bars(): void
    {
        $this->check($this->api, true, '2026-12-20 13:20');
        $this->check($this->api, true, '2026-12-20 15:10');

        $bars = $this->fetch()
            ->assertJsonPath('data.window.bucket', 'hour')
            ->assertJsonPath('data.window.incident_days', 3)
            ->assertJsonCount(72, 'data.monitors.0.bars')
            ->json('data.monitors.0.bars');

        $this->assertSame('2026-12-17T16:00:00+00:00', $bars[0]['from']);
        $this->assertSame('2026-12-20T15:00:00+00:00', $bars[71]['from']);
        $this->assertSame(['operational', 'no_data', 'operational'], array_column(array_slice($bars, 69), 'level'));
        $this->assertSame(100, $bars[69]['uptime_percent']);
    }

    public function test_pro_plan_shows_90_daily_utc_bars(): void
    {
        $this->makePro();
        $this->check($this->api, true, '2026-12-19 08:00');

        $bars = $this->fetch()
            ->assertJsonPath('data.window.bucket', 'day')
            ->assertJsonPath('data.window.incident_days', 7)
            ->assertJsonCount(90, 'data.monitors.0.bars')
            ->json('data.monitors.0.bars');

        $this->assertSame('2026-09-22T00:00:00+00:00', $bars[0]['from']);
        $this->assertSame('2026-12-20T00:00:00+00:00', $bars[89]['from']);
        $this->assertSame('operational', $bars[88]['level']);
    }

    public function test_bar_colour_comes_from_confirmed_downtime(): void
    {
        $this->makePro();

        // Dec 19: 10 min down, under 1% of the day
        $this->check($this->api, true, '2026-12-19 08:00');
        $this->incident($this->api, '2026-12-19 09:00', '2026-12-19 09:10');
        // Dec 18: 2 hours down
        $this->check($this->api, true, '2026-12-18 08:00');
        $this->incident($this->api, '2026-12-18 09:00', '2026-12-18 11:00');
        // Dec 17: a failed check that never became an incident
        $this->check($this->api, true, '2026-12-17 08:00');
        $this->check($this->api, false, '2026-12-17 08:05');
        // Dec 16: nothing recorded
        // Today: down since 15:00, 30 of the 930 minutes so far
        $this->incident($this->api, '2026-12-20 15:00');

        $bars = $this->fetch()->json('data.monitors.0.bars');
        [$dec16, $dec17, $dec18, $dec19, $today] = array_slice($bars, 85);

        $this->assertSame('no_data', $dec16['level']);
        $this->assertSame(['operational', 50, 0], [$dec17['level'], $dec17['uptime_percent'], $dec17['downtime_seconds']]);
        $this->assertSame(['major', 7200], [$dec18['level'], $dec18['downtime_seconds']]);
        $this->assertSame(['minor', 600], [$dec19['level'], $dec19['downtime_seconds']]);
        $this->assertSame(['major', 1800], [$today['level'], $today['downtime_seconds']]);
    }

    public function test_overall_status_counts_live_monitors_only(): void
    {
        $web = $this->addToPage(Monitor::factory()->for($this->owner)->create(['name' => 'Website', 'status' => MonitorStatus::Up]));
        $this->fetch()->assertJsonPath('data.status', 'operational');

        $web->forceFill(['status' => MonitorStatus::Down])->save();
        $this->fetch()->assertJsonPath('data.status', 'partial_outage');

        $this->api->forceFill(['status' => MonitorStatus::Down])->save();
        $this->fetch()->assertJsonPath('data.status', 'major_outage');

        // Paused and never-checked monitors don't count
        $this->api->pause(PauseReason::User);
        $web->forceFill(['status' => MonitorStatus::Pending])->save();
        $this->fetch()
            ->assertJsonPath('data.status', 'no_data')
            ->assertJsonPath('data.monitors.0.status', 'paused')
            ->assertJsonPath('data.monitors.1.status', 'pending')
            ->assertJsonPath('data.monitors.1.name', 'Website');
    }

    public function test_recent_incidents_are_listed_ongoing_first(): void
    {
        $web = $this->addToPage(Monitor::factory()->for($this->owner)->create(['name' => 'Website']));
        $this->incident($this->api, '2026-12-15 10:00', '2026-12-15 10:30');
        $this->incident($this->api, '2026-12-19 10:00', '2026-12-19 10:30');
        $this->incident($web, '2026-12-20 12:00');

        $this->fetch()
            ->assertJsonCount(2, 'data.incidents')
            ->assertJsonPath('data.incidents.0', ['monitor' => 'Website', 'started_at' => '2026-12-20T12:00:00+00:00', 'resolved_at' => null])
            ->assertJsonPath('data.incidents.1.monitor', 'Public API')
            ->assertJsonPath('data.incidents.1.resolved_at', '2026-12-19T10:30:00+00:00');
    }

    public function test_page_is_cached_until_the_owner_edits_it(): void
    {
        $this->getJson('/api/v1/public/status-pages/acme')->assertJsonPath('data.title', 'Acme status');

        $this->page->update(['title' => 'Changed behind the cache']);
        $this->getJson('/api/v1/public/status-pages/acme')->assertJsonPath('data.title', 'Acme status');

        $this->actingAs($this->owner)->putJson('/api/v1/status-page', [
            'title' => 'Acme services',
            'slug' => 'acme',
            'is_published' => true,
            'monitors' => [['id' => $this->api->id, 'display_name' => 'Public API']],
        ])->assertOk();

        $this->getJson('/api/v1/public/status-pages/acme')->assertJsonPath('data.title', 'Acme services');
    }
}
