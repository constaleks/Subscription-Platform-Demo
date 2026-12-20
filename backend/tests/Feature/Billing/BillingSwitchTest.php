<?php

namespace Tests\Feature\Billing;

use App\Models\Subscription;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Guards of the interval switch. Every case here is refused before any Stripe call;
 * the Stripe paths are tested by hand with a test clock.
 */
class BillingSwitchTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'plans.pro.stripe_price_monthly' => 'price_monthly_test',
            'plans.pro.stripe_price_yearly' => 'price_yearly_test',
        ]);

        $this->user = User::factory()->create(['stripe_id' => 'cus_test']);
    }

    private function subscribe(?string $price = 'price_monthly_test', array $attributes = []): Subscription
    {
        $subscription = $this->user->subscriptions()->create([
            'type' => 'default',
            'stripe_id' => 'sub_'.uniqid(),
            'stripe_status' => 'active',
            'stripe_price' => $price,
            'quantity' => $price ? 1 : null,
        ]);

        $subscription->forceFill($attributes)->save();

        return $subscription;
    }

    public function test_guest_cannot_use_switch_endpoints(): void
    {
        $this->getJson('/api/v1/billing/switch-preview?interval=yearly')->assertUnauthorized();
        $this->postJson('/api/v1/billing/switch', ['interval' => 'yearly'])->assertUnauthorized();
        $this->deleteJson('/api/v1/billing/switch')->assertUnauthorized();
    }

    public function test_interval_is_validated(): void
    {
        $this->subscribe();
        $this->actingAs($this->user);

        $this->getJson('/api/v1/billing/switch-preview')->assertJsonValidationErrors('interval');
        $this->postJson('/api/v1/billing/switch', ['interval' => 'weekly'])->assertJsonValidationErrors('interval');
    }

    public function test_switch_requires_a_subscription(): void
    {
        $this->actingAs($this->user);

        $this->getJson('/api/v1/billing/switch-preview?interval=yearly')
            ->assertConflict()
            ->assertJsonPath('message', 'You have no active subscription.');
        $this->postJson('/api/v1/billing/switch', ['interval' => 'yearly'])->assertConflict();
    }

    public function test_switch_is_refused_for_an_unknown_price(): void
    {
        $this->subscribe('price_legacy');
        $this->actingAs($this->user);

        $this->postJson('/api/v1/billing/switch', ['interval' => 'yearly'])
            ->assertConflict()
            ->assertJsonPath('message', 'Plan switching is unavailable for your subscription. Please contact support.');
    }

    public function test_switch_is_refused_for_a_subscription_with_several_items(): void
    {
        $this->subscribe(null);
        $this->actingAs($this->user);

        $this->postJson('/api/v1/billing/switch', ['interval' => 'yearly'])
            ->assertConflict()
            ->assertJsonPath('message', 'Plan switching is unavailable for your subscription. Please contact support.');
    }

    public function test_switch_to_the_same_interval_is_refused(): void
    {
        $this->subscribe('price_yearly_test');
        $this->actingAs($this->user);

        $this->getJson('/api/v1/billing/switch-preview?interval=yearly')
            ->assertConflict()
            ->assertJsonPath('message', "You're already on the yearly plan.");
    }

    public function test_a_second_scheduled_switch_is_refused(): void
    {
        $this->subscribe('price_yearly_test', [
            'stripe_schedule_id' => 'sub_sched_test',
            'scheduled_price' => 'price_monthly_test',
            'scheduled_at' => now()->addMonths(6),
        ]);
        $this->actingAs($this->user);

        $this->postJson('/api/v1/billing/switch', ['interval' => 'monthly'])
            ->assertConflict()
            ->assertJsonPath('message', 'A switch to monthly is already scheduled.');
    }

    public function test_switching_a_cancelled_subscription_needs_confirmation(): void
    {
        $this->subscribe('price_yearly_test', ['ends_at' => now()->addMonth()]);
        $this->actingAs($this->user);

        $this->postJson('/api/v1/billing/switch', ['interval' => 'monthly'])
            ->assertConflict()
            ->assertJsonPath('message', 'Switching will resume your cancelled subscription. Please confirm.');

        $this->assertNotNull($this->user->subscription('default')->ends_at);
    }

    public function test_an_expired_preview_is_refused(): void
    {
        $this->subscribe();
        $this->actingAs($this->user);

        $this->postJson('/api/v1/billing/switch', [
            'interval' => 'yearly',
            'proration_date' => now()->subHour()->getTimestamp(),
        ])
            ->assertConflict()
            ->assertJsonPath('message', 'This price preview has expired. Please review the amount again.');
    }

    public function test_keeping_the_interval_requires_a_pending_switch(): void
    {
        $this->subscribe('price_yearly_test');
        $this->actingAs($this->user);

        $this->deleteJson('/api/v1/billing/switch')
            ->assertConflict()
            ->assertJsonPath('message', 'There is no scheduled plan switch.');
    }

    public function test_misconfigured_prices_return_503(): void
    {
        $this->actingAs($this->user);
        config(['plans.pro.stripe_price_yearly' => 'prod_abc']);

        $this->postJson('/api/v1/billing/checkout', ['interval' => 'monthly'])
            ->assertStatus(503)
            ->assertJsonPath('message', 'Billing is temporarily unavailable. Please try again later.');
    }
}
