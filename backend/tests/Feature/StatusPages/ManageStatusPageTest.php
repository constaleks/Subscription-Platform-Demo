<?php

namespace Tests\Feature\StatusPages;

use App\Models\Monitor;
use App\Models\StatusPage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Tests\TestCase;

class ManageStatusPageTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();
        $this->actingAs($this->user);
    }

    private function payload(array $overrides = []): array
    {
        return [
            'title' => 'Acme status',
            'slug' => 'acme',
            'description' => 'Live status of Acme services',
            'is_published' => true,
            'monitors' => [],
            ...$overrides,
        ];
    }

    public function test_guest_cannot_manage_a_page(): void
    {
        Auth::forgetGuards();

        $this->getJson('/api/v1/status-page')->assertUnauthorized();
        $this->postJson('/api/v1/status-page', $this->payload())->assertUnauthorized();
        $this->putJson('/api/v1/status-page', $this->payload())->assertUnauthorized();
        $this->deleteJson('/api/v1/status-page')->assertUnauthorized();
    }

    public function test_show_returns_null_before_a_page_exists(): void
    {
        $this->getJson('/api/v1/status-page')->assertOk()->assertExactJson(['data' => null]);
    }

    public function test_page_is_created_with_monitors_in_the_given_order(): void
    {
        $api = Monitor::factory()->for($this->user)->create(['name' => 'API']);
        $web = Monitor::factory()->for($this->user)->create(['name' => 'Website']);

        $this->postJson('/api/v1/status-page', $this->payload([
            'monitors' => [
                ['id' => $web->id, 'display_name' => 'Storefront'],
                ['id' => $api->id, 'display_name' => null],
            ],
        ]))
            ->assertCreated()
            ->assertJsonPath('data.slug', 'acme')
            ->assertJsonPath('data.monitors', [
                ['id' => $web->id, 'name' => 'Website', 'display_name' => 'Storefront'],
                ['id' => $api->id, 'name' => 'API', 'display_name' => null],
            ]);

        $this->assertDatabaseHas('status_pages', ['user_id' => $this->user->id, 'title' => 'Acme status', 'slug' => 'acme']);
    }

    public function test_show_returns_the_page(): void
    {
        $page = StatusPage::factory()->for($this->user)->create(['slug' => 'acme']);
        $monitor = Monitor::factory()->for($this->user)->create(['name' => 'API']);
        $page->monitors()->attach($monitor->id, ['display_name' => 'Public API', 'position' => 0]);

        $this->getJson('/api/v1/status-page')
            ->assertOk()
            ->assertJsonPath('data.slug', 'acme')
            ->assertJsonPath('data.monitors', [['id' => $monitor->id, 'name' => 'API', 'display_name' => 'Public API']]);
    }

    public function test_a_user_has_at_most_one_page(): void
    {
        StatusPage::factory()->for($this->user)->create();

        $this->postJson('/api/v1/status-page', $this->payload())
            ->assertStatus(409)
            ->assertJsonPath('message', 'You already have a status page.');
    }

    public function test_slug_must_be_well_formed_and_unique(): void
    {
        StatusPage::factory()->create(['slug' => 'taken']);

        foreach (['Upper', 'with space', 'double--dash', '-edge', 'ab'] as $slug) {
            $this->postJson('/api/v1/status-page', $this->payload(['slug' => $slug]))->assertJsonValidationErrors('slug');
        }

        $this->postJson('/api/v1/status-page', $this->payload(['slug' => 'taken']))
            ->assertJsonValidationErrors(['slug' => 'This address is already taken.']);
    }

    public function test_only_own_monitors_can_be_shown(): void
    {
        $foreign = Monitor::factory()->create();

        $this->postJson('/api/v1/status-page', $this->payload(['monitors' => [['id' => $foreign->id]]]))
            ->assertJsonValidationErrors(['monitors.0.id' => 'Pick one of your own monitors.']);
    }

    public function test_page_is_updated_and_monitors_resynced(): void
    {
        $page = StatusPage::factory()->for($this->user)->create(['slug' => 'acme']);
        $api = Monitor::factory()->for($this->user)->create(['name' => 'API']);
        $web = Monitor::factory()->for($this->user)->create(['name' => 'Website']);
        $page->monitors()->attach([$api->id => ['position' => 0], $web->id => ['position' => 1]]);

        // Keeping its own slug doesn't count as "taken"
        $this->putJson('/api/v1/status-page', $this->payload([
            'title' => 'Renamed',
            'is_published' => false,
            'monitors' => [['id' => $web->id, 'display_name' => 'Shop']],
        ]))
            ->assertOk()
            ->assertJsonPath('data.title', 'Renamed')
            ->assertJsonPath('data.is_published', false)
            ->assertJsonPath('data.monitors', [['id' => $web->id, 'name' => 'Website', 'display_name' => 'Shop']]);
    }

    public function test_update_and_delete_need_an_existing_page(): void
    {
        $this->putJson('/api/v1/status-page', $this->payload())->assertNotFound();
        $this->deleteJson('/api/v1/status-page')->assertNotFound();
    }

    public function test_page_is_deleted_but_its_monitors_are_kept(): void
    {
        $page = StatusPage::factory()->for($this->user)->create();
        $monitor = Monitor::factory()->for($this->user)->create();
        $page->monitors()->attach($monitor->id);

        $this->deleteJson('/api/v1/status-page')->assertNoContent();

        $this->assertModelMissing($page);
        $this->assertModelExists($monitor);
        $this->assertDatabaseCount('monitor_status_page', 0);
    }
}
