<?php

namespace Tests\Feature\Dashboard;

use App\Models\Incident;
use App\Models\Monitor;
use App\Models\MonitorCheck;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;
use Illuminate\Support\Facades\Auth;

/**
 * The dashboard and the per-monitor performance endpoint share PerformanceStats.
 * The user is on the free plan (3 days of history) unless a test subscribes them.
 */
class DashboardTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Monitor $alpha;

    private Monitor $beta;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo(now()->startOfSecond());

        $this->user = User::factory()->create();
        $this->alpha = Monitor::factory()->for($this->user)->create(['name' => 'Alpha']);
        $this->beta = Monitor::factory()->for($this->user)->create(['name' => 'Beta']);
        $this->actingAs($this->user);
    }

    private function check(Monitor $monitor, bool $isUp, string $ago, ?int $responseTimeMs = 100): void
    {
        MonitorCheck::create([
            'monitor_id' => $monitor->id,
            'is_up' => $isUp,
            'http_status_code' => $isUp ? 200 : null,
            'response_time_ms' => $responseTimeMs,
            'checked_at' => now()->sub($ago),
        ]);
    }

    public function test_guest_cannot_see_stats(): void
    {
        Auth::forgetGuards();

        $this->getJson('/api/v1/dashboard')->assertUnauthorized();
        $this->getJson('/api/v1/incidents')->assertUnauthorized();
        $this->getJson("/api/v1/monitors/{$this->alpha->id}/performance")->assertUnauthorized();
    }

    public function test_range_must_be_allowed_by_the_plan(): void
    {
        $this->getJson('/api/v1/dashboard')
            ->assertOk()
            ->assertJsonPath('data.days', 1)
            ->assertJsonPath('data.available_days', [1, 3]);

        $this->getJson('/api/v1/dashboard?days=3')->assertOk();
        $this->getJson('/api/v1/dashboard?days=7')->assertJsonValidationErrors('days');
        $this->getJson('/api/v1/incidents?days=30')->assertJsonValidationErrors('days');
    }

    public function test_pro_plan_gets_longer_ranges(): void
    {
        $this->user->subscriptions()->create([
            'type' => 'default',
            'stripe_id' => 'sub_test',
            'stripe_status' => 'active',
            'stripe_price' => 'price_test',
            'quantity' => 1,
        ]);

        $this->getJson('/api/v1/dashboard?days=30')
            ->assertOk()
            ->assertJsonPath('data.available_days', [1, 7, 30, 90]);
    }

    public function test_totals_cover_all_monitors_and_nothing_else(): void
    {
        $this->check($this->alpha, true, '1 hour', 100);
        $this->check($this->alpha, false, '2 hours', null); // timeout: no response time
        $this->check($this->beta, true, '3 hours', 300);
        $this->check($this->beta, true, '2 days', 900);     // outside the 24h window

        $foreign = Monitor::factory()->create();
        $this->check($foreign, false, '1 hour', 5000);

        $this->getJson('/api/v1/dashboard')
            ->assertJsonPath('data.current.checks_total', 3)
            ->assertJsonPath('data.current.checks_failed', 1)
            ->assertJsonPath('data.current.uptime_percent', 66.66)
            ->assertJsonPath('data.current.avg_response_ms', 200);
    }

    public function test_previous_period_is_compared_only_inside_the_plans_history(): void
    {
        $this->check($this->alpha, true, '1 hour', 100);
        $this->check($this->alpha, false, '30 hours', null);

        // 24h: the 24h before are still inside the 3 days of history
        $this->getJson('/api/v1/dashboard?days=1')
            ->assertJsonPath('data.previous.checks_total', 1)
            ->assertJsonPath('data.previous.uptime_percent', 0);

        // 3 days: the 3 days before are not
        $this->getJson('/api/v1/dashboard?days=3')
            ->assertJsonPath('data.previous', null);
    }

    public function test_series_has_fixed_buckets_and_keeps_empty_ones_empty(): void
    {
        $this->check($this->alpha, true, '23 hours 30 minutes', 100);
        $this->check($this->alpha, true, '20 minutes', 300);
        $this->check($this->beta, false, '10 minutes', null);

        $series = $this->getJson('/api/v1/dashboard')->assertOk()->json('data.series');

        $this->assertCount(24, $series); // hourly for 24h
        $this->assertSame(now()->subDay()->toIso8601String(), $series[0]['from']);
        $this->assertSame(1, $series[0]['checks_total']);
        $this->assertSame(2, $series[23]['checks_total']);
        $this->assertSame(1, $series[23]['checks_failed']);
        $this->assertSame(300, $series[23]['avg_response_ms']);
        $this->assertSame(['checks_total' => 0, 'checks_failed' => 0, 'uptime_percent' => null, 'avg_response_ms' => null],
            array_diff_key($series[10], ['from' => true]));
        $this->assertSame(3, array_sum(array_column($series, 'checks_total')));

        // 3 days: 3-hour buckets
        $this->assertCount(24, $this->getJson('/api/v1/dashboard?days=3')->json('data.series'));
    }

    public function test_dashboard_lists_every_monitor_with_its_own_numbers(): void
    {
        $this->check($this->alpha, true, '1 hour', 100);
        $this->check($this->alpha, false, '2 hours', null);

        $this->getJson('/api/v1/dashboard')
            ->assertJsonCount(2, 'data.monitors')
            ->assertJsonPath('data.monitors.0.name', 'Alpha')
            ->assertJsonPath('data.monitors.0.uptime_percent', 50)
            ->assertJsonPath('data.monitors.1.name', 'Beta')
            ->assertJsonPath('data.monitors.1.checks_total', 0)
            ->assertJsonPath('data.monitors.1.uptime_percent', null);
    }

    public function test_incidents_and_downtime_are_clipped_to_each_period(): void
    {
        // 25h ago to 23h ago: one hour in the last 24h, one hour in the 24h before
        Incident::create([
            'monitor_id' => $this->alpha->id,
            'started_at' => now()->subHours(25),
            'resolved_at' => now()->subHours(23),
        ]);

        // Still open: counts until now
        Incident::create(['monitor_id' => $this->beta->id, 'started_at' => now()->subMinutes(10)]);

        $this->getJson('/api/v1/dashboard')
            ->assertJsonPath('data.current.incidents', 2)
            ->assertJsonPath('data.current.downtime_seconds', 3600 + 600)
            ->assertJsonPath('data.previous.incidents', 1)
            ->assertJsonPath('data.previous.downtime_seconds', 3600);
    }

    public function test_monitor_performance_covers_only_that_monitor(): void
    {
        $this->check($this->alpha, false, '1 hour', null);
        $this->check($this->beta, true, '1 hour', 300);

        $this->getJson("/api/v1/monitors/{$this->beta->id}/performance")
            ->assertOk()
            ->assertJsonPath('data.current.checks_total', 1)
            ->assertJsonPath('data.current.uptime_percent', 100)
            ->assertJsonMissingPath('data.monitors');

        $this->getJson('/api/v1/monitors/'.Monitor::factory()->create()->id.'/performance')->assertNotFound();
    }

    public function test_incident_list_spans_all_monitors_ongoing_first(): void
    {
        $resolved = Incident::create([
            'monitor_id' => $this->alpha->id,
            'started_at' => now()->subMinutes(30),
            'resolved_at' => now()->subMinutes(20),
        ]);
        $ongoing = Incident::create(['monitor_id' => $this->beta->id, 'started_at' => now()->subHours(2)]);
        Incident::create([
            'monitor_id' => $this->alpha->id,
            'started_at' => now()->subDays(2),
            'resolved_at' => now()->subDays(2)->addMinutes(5),
        ]);
        Incident::create(['monitor_id' => Monitor::factory()->create()->id, 'started_at' => now()->subMinute()]);

        $this->getJson('/api/v1/incidents?days=1')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $ongoing->id)
            ->assertJsonPath('data.0.monitor.name', 'Beta')
            ->assertJsonPath('data.1.id', $resolved->id);

        // Without a range: everything of the user's, nothing of anyone else's
        $this->getJson('/api/v1/incidents')->assertJsonCount(3, 'data');
    }

    public function test_monitor_incidents_can_be_limited_to_a_range(): void
    {
        Incident::create([
            'monitor_id' => $this->alpha->id,
            'started_at' => now()->subDays(2),
            'resolved_at' => now()->subDays(2)->addMinutes(5),
        ]);
        Incident::create(['monitor_id' => $this->alpha->id, 'started_at' => now()->subMinutes(5)]);

        $this->getJson("/api/v1/monitors/{$this->alpha->id}/incidents?days=1")
            ->assertJsonCount(1, 'data')
            ->assertJsonMissingPath('data.0.monitor');

        $this->getJson("/api/v1/monitors/{$this->alpha->id}/incidents")->assertJsonCount(2, 'data');
    }
}
