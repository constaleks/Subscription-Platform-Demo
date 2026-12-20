<?php

namespace App\Listeners;

use App\Models\Subscription;
use Laravel\Cashier\Events\WebhookReceived;

/**
 * Stripe is the source of truth for a scheduled interval switch. Clears the local
 * pending fields when the schedule ends for any reason: the switch happened, or
 * someone released or cancelled it outside the app (dashboard, Customer Portal).
 *
 * Listens to WebhookReceived, not WebhookHandled: Cashier only fires the latter for
 * events it has a handler for, and it has none for subscription_schedule.*.
 * Every branch only clears fields, so duplicate webhooks are harmless. Events can also
 * arrive out of order (e.g. the subscription.updated sent by resume() landing after a
 * new schedule was saved), so that branch re-reads the subscription from Stripe first.
 */
class SyncPendingSwitch
{
    private const SCHEDULE_ENDED = [
        'subscription_schedule.released',
        'subscription_schedule.canceled',
        'subscription_schedule.completed',
        'subscription_schedule.aborted',
    ];

    public function handle(WebhookReceived $event): void
    {
        $type = $event->payload['type'] ?? null;
        $object = $event->payload['data']['object'] ?? [];

        if (in_array($type, self::SCHEDULE_ENDED, true) && isset($object['id'])) {
            Subscription::query()
                ->where('stripe_schedule_id', $object['id'])
                ->get()
                ->each->clearPendingSwitch();

            return;
        }

        if ($type !== 'customer.subscription.updated' || ! isset($object['id'])) {
            return;
        }

        $subscription = Subscription::query()
            ->where('stripe_id', $object['id'])
            ->whereNotNull('stripe_schedule_id')
            ->first();

        if (! $subscription) {
            return;
        }

        $items = $object['items']['data'] ?? [];
        $price = count($items) === 1 ? ($items[0]['price']['id'] ?? null) : null;

        // The switch happened: phase 2 started. Releasing now keeps the new price and frees
        // the subscription, instead of leaving the schedule attached for another month.
        if ($price !== null && $price === $subscription->scheduled_price) {
            $this->completeSwitch($subscription);

            return;
        }

        if (! array_key_exists('schedule', $object)) {
            return;
        }

        $schedule = is_array($object['schedule']) ? ($object['schedule']['id'] ?? null) : $object['schedule'];

        if (
            $schedule !== $subscription->stripe_schedule_id
            && $this->currentScheduleId($subscription) !== $subscription->stripe_schedule_id
        ) {
            $subscription->clearPendingSwitch();
        }
    }

    /** The two Stripe calls below are overridden in tests, which never reach Stripe. */
    protected function completeSwitch(Subscription $subscription): void
    {
        $subscription->cancelPendingSwitch();
    }

    protected function currentScheduleId(Subscription $subscription): ?string
    {
        return $subscription->stripeScheduleId();
    }
}
