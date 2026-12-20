<?php

namespace Tests\Feature\Billing;

use App\Listeners\SyncPendingSwitch;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Stripe is the source of truth: the local pending switch must follow the schedule.
 */
class BillingWebhookTest extends TestCase
{
    use RefreshDatabase;

    private Subscription $subscription;

    /** What Stripe reports as the subscription's current schedule (instead of an API call). */
    private ?string $stripeSchedule = null;

    /** @var list<string> */
    private array $completed = [];

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'cashier.webhook.secret' => null,
            'plans.pro.stripe_price_monthly' => 'price_monthly_test',
            'plans.pro.stripe_price_yearly' => 'price_yearly_test',
        ]);

        $user = User::factory()->create(['stripe_id' => 'cus_test']);

        $this->subscription = $user->subscriptions()->create([
            'type' => 'default',
            'stripe_id' => 'sub_test',
            'stripe_status' => 'active',
            'stripe_price' => 'price_yearly_test',
            'quantity' => 1,
        ]);

        $this->subscription->forceFill([
            'stripe_schedule_id' => 'sub_sched_test',
            'scheduled_price' => 'price_monthly_test',
            'scheduled_at' => now()->addMonths(6),
        ])->save();

        $test = $this;

        $this->app->bind(SyncPendingSwitch::class, fn () => new class($test) extends SyncPendingSwitch
        {
            public function __construct(private BillingWebhookTest $test) {}

            protected function currentScheduleId(Subscription $subscription): ?string
            {
                return $this->test->stripeSchedule();
            }

            protected function completeSwitch(Subscription $subscription): void
            {
                $this->test->recordCompleted($subscription->stripe_schedule_id);
                $subscription->clearPendingSwitch();
            }
        });
    }

    public function stripeSchedule(): ?string
    {
        return $this->stripeSchedule;
    }

    public function recordCompleted(string $scheduleId): void
    {
        $this->completed[] = $scheduleId;
    }

    private function subscriptionUpdated(string $price, ?string $schedule): array
    {
        return [
            'type' => 'customer.subscription.updated',
            'data' => ['object' => [
                'id' => 'sub_test',
                'customer' => 'cus_test',
                'status' => 'active',
                'schedule' => $schedule,
                'cancel_at_period_end' => false,
                'items' => ['data' => [[
                    'id' => 'si_test',
                    'quantity' => 1,
                    'price' => ['id' => $price, 'product' => 'prod_test'],
                ]]],
            ]],
        ];
    }

    public function test_released_schedule_clears_the_pending_switch(): void
    {
        $this->postJson('/stripe/webhook', [
            'type' => 'subscription_schedule.released',
            'data' => ['object' => ['id' => 'sub_sched_test']],
        ])->assertOk();

        $this->assertFalse($this->subscription->fresh()->hasPendingSwitch());
    }

    public function test_another_schedule_event_leaves_the_pending_switch_alone(): void
    {
        $this->postJson('/stripe/webhook', [
            'type' => 'subscription_schedule.canceled',
            'data' => ['object' => ['id' => 'sub_sched_other']],
        ])->assertOk();

        $this->assertTrue($this->subscription->fresh()->hasPendingSwitch());
    }

    public function test_detached_schedule_clears_the_pending_switch(): void
    {
        $this->postJson('/stripe/webhook', $this->subscriptionUpdated('price_yearly_test', null))->assertOk();

        $this->assertFalse($this->subscription->fresh()->hasPendingSwitch());
    }

    public function test_a_stale_event_without_schedule_is_ignored_when_stripe_still_has_it(): void
    {
        $this->stripeSchedule = 'sub_sched_test';

        $this->postJson('/stripe/webhook', $this->subscriptionUpdated('price_yearly_test', null))->assertOk();

        $this->assertTrue($this->subscription->fresh()->hasPendingSwitch());
    }

    public function test_the_switch_happening_releases_the_schedule_and_updates_the_price(): void
    {
        $this->postJson('/stripe/webhook', $this->subscriptionUpdated('price_monthly_test', 'sub_sched_test'))->assertOk();

        $subscription = $this->subscription->fresh();

        $this->assertSame(['sub_sched_test'], $this->completed);
        $this->assertFalse($subscription->hasPendingSwitch());
        $this->assertSame('price_monthly_test', $subscription->stripe_price);
    }

    public function test_user_payload_shows_the_pending_switch(): void
    {
        $this->actingAs($this->subscription->owner)
            ->getJson('/api/v1/auth/me')
            ->assertJsonPath('data.subscription.interval', 'yearly')
            ->assertJsonPath('data.subscription.switchable', true)
            ->assertJsonPath('data.subscription.pending_switch.interval', 'monthly');
    }
}
