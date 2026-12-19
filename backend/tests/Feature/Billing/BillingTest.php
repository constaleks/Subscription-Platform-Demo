<?php

namespace Tests\Feature\Billing;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Cashier\Subscription;
use Tests\TestCase;

/**
 * The happy paths (Checkout session, cancel, resume, portal) call the Stripe API
 * and are checked manually with test cards. These tests cover everything around them:
 * auth, validation, the guards that stop invalid transitions, and the user payload.
 */
class BillingTest extends TestCase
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

    /** What Cashier's webhook would have stored after a successful Checkout. */
    private function subscribe(string $price = 'price_monthly_test', array $attributes = []): Subscription
    {
        return $this->user->subscriptions()->create([
            'type' => 'default',
            'stripe_id' => 'sub_'.uniqid(),
            'stripe_status' => 'active',
            'stripe_price' => $price,
            'quantity' => 1,
            ...$attributes,
        ]);
    }

    public function test_guest_cannot_use_billing_endpoints(): void
    {
        foreach (['checkout', 'cancel', 'resume', 'portal'] as $action) {
            $this->postJson("/api/v1/billing/{$action}")->assertUnauthorized();
        }
    }

    public function test_checkout_requires_a_valid_interval(): void
    {
        $this->actingAs($this->user);

        $this->postJson('/api/v1/billing/checkout')->assertJsonValidationErrors('interval');
        $this->postJson('/api/v1/billing/checkout', ['interval' => 'weekly'])->assertJsonValidationErrors('interval');
    }

    public function test_checkout_is_refused_when_already_subscribed(): void
    {
        $this->subscribe();
        $this->actingAs($this->user);

        $this->postJson('/api/v1/billing/checkout', ['interval' => 'yearly'])
            ->assertConflict()
            ->assertJsonPath('message', 'You already have an active subscription.');
    }

    public function test_checkout_is_refused_during_grace_period(): void
    {
        // Still Pro until ends_at: resuming is the way back, not a second subscription
        $this->subscribe(attributes: ['ends_at' => now()->addWeek()]);
        $this->actingAs($this->user);

        $this->postJson('/api/v1/billing/checkout', ['interval' => 'monthly'])->assertConflict();
    }

    public function test_cancel_requires_an_active_subscription(): void
    {
        $this->actingAs($this->user);

        $this->postJson('/api/v1/billing/cancel')
            ->assertConflict()
            ->assertJsonPath('message', 'You have no active subscription.');
    }

    public function test_cancel_is_refused_when_already_cancelled(): void
    {
        $this->subscribe(attributes: ['ends_at' => now()->addWeek()]);
        $this->actingAs($this->user);

        $this->postJson('/api/v1/billing/cancel')
            ->assertConflict()
            ->assertJsonPath('message', 'Your subscription is already cancelled.');
    }

    public function test_resume_requires_a_grace_period(): void
    {
        $this->subscribe();
        $this->actingAs($this->user);

        $this->postJson('/api/v1/billing/resume')->assertConflict();
    }

    public function test_ended_subscription_cannot_be_resumed(): void
    {
        $this->subscribe(attributes: ['stripe_status' => 'canceled', 'ends_at' => now()->subDay()]);
        $this->actingAs($this->user);

        $this->postJson('/api/v1/billing/resume')->assertConflict();
    }

    public function test_portal_requires_a_stripe_customer(): void
    {
        // stripe_id is not mass assignable, so update() would silently ignore it
        $this->user->forceFill(['stripe_id' => null])->save();
        $this->actingAs($this->user);

        $this->postJson('/api/v1/billing/portal')
            ->assertConflict()
            ->assertJsonPath('message', 'You have no billing account yet.');
    }

    public function test_free_user_has_no_subscription(): void
    {
        $this->actingAs($this->user);

        $this->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.plan.key', 'free')
            ->assertJsonPath('data.subscription', null);
    }

    public function test_pro_user_sees_subscription_interval(): void
    {
        $this->subscribe('price_yearly_test');
        $this->actingAs($this->user);

        $this->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.plan.key', 'pro')
            ->assertJsonPath('data.subscription.interval', 'yearly')
            ->assertJsonPath('data.subscription.on_grace_period', false)
            ->assertJsonPath('data.subscription.ends_at', null);
    }

    public function test_cancelled_user_stays_pro_until_period_end(): void
    {
        $this->subscribe(attributes: ['ends_at' => now()->addWeek()]);
        $this->actingAs($this->user);

        $this->getJson('/api/v1/auth/me')
            ->assertJsonPath('data.plan.key', 'pro')
            ->assertJsonPath('data.subscription.on_grace_period', true)
            ->assertJsonPath('data.subscription.ends_at', fn (?string $endsAt) => $endsAt !== null);
    }

    public function test_ended_subscription_means_free(): void
    {
        $this->subscribe(attributes: ['stripe_status' => 'canceled', 'ends_at' => now()->subDay()]);
        $this->actingAs($this->user);

        $this->getJson('/api/v1/auth/me')
            ->assertJsonPath('data.plan.key', 'free')
            ->assertJsonPath('data.subscription', null);
    }
}
