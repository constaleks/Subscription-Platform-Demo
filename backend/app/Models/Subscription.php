<?php

namespace App\Models;

use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Laravel\Cashier\Cashier;
use Laravel\Cashier\Subscription as CashierSubscription;
use Stripe\Exception\InvalidRequestException;
use Stripe\Invoice as StripeInvoice;
use Throwable;

class Subscription extends CashierSubscription
{
    protected function casts(): array
    {
        return [
            'scheduled_at' => 'datetime',
        ];
    }

    public function hasPendingSwitch(): bool
    {
        return $this->stripe_schedule_id !== null;
    }

    public function clearPendingSwitch(): void
    {
        $this->forceFill([
            'stripe_schedule_id' => null,
            'scheduled_price' => null,
            'scheduled_at' => null,
        ])->save();
    }

    /**
     * The invoice an immediate swapAndInvoice($price) would create.
     *
     * Cashier's previewInvoice() can't be used: it builds `subscription_details` itself
     * and a top-level option would overwrite it, so proration_date couldn't be pinned.
     * Calling Stripe directly also surfaces errors instead of returning null.
     */
    public function previewSwapAndInvoice(string $price, int $prorationDate): StripeInvoice
    {
        $this->guardAgainstIncomplete();
        $this->alwaysInvoice();

        $items = $this->mergeItemsThatShouldBeDeletedDuringSwap($this->parseSwapPrices([$price]));

        $details = Collection::make($this->getSwapOptions($items))
            ->only(['billing_cycle_anchor', 'cancel_at_period_end', 'items', 'proration_behavior', 'trial_end'])
            ->put('proration_date', $prorationDate)
            ->all();

        return Cashier::stripe()->invoices->createPreview([
            'customer' => $this->owner->stripe_id,
            'subscription' => $this->stripe_id,
            'subscription_details' => $details,
        ]);
    }

    /**
     * Switch to $price when the current period ends, using a Stripe Subscription Schedule.
     * If the second step fails, the schedule is released so nothing is left half-done.
     */
    public function scheduleSwitch(string $price): void
    {
        $stripe = Cashier::stripe();

        // Phase 1 of the new schedule is the current period on the current price
        $schedule = $stripe->subscriptionSchedules->create(['from_subscription' => $this->stripe_id]);

        try {
            $current = $schedule->phases[0];
            $currentItem = $current->items[0];
            $quantity = $currentItem->quantity ?? 1;

            $stripe->subscriptionSchedules->update($schedule->id, [
                'end_behavior' => 'release',
                'phases' => [
                    [
                        'items' => [[
                            'price' => is_string($currentItem->price) ? $currentItem->price : $currentItem->price->id,
                            'quantity' => $quantity,
                        ]],
                        'start_date' => $current->start_date,
                        'end_date' => $current->end_date,
                    ],
                    [
                        'items' => [['price' => $price, 'quantity' => $quantity]],
                        'duration' => ['interval' => 'month', 'interval_count' => 1],
                        'proration_behavior' => 'none',
                    ],
                ],
            ]);
        } catch (Throwable $e) {
            $this->releaseSchedule($schedule->id);

            throw $e;
        }

        $this->forceFill([
            'stripe_schedule_id' => $schedule->id,
            'scheduled_price' => $price,
            'scheduled_at' => Carbon::createFromTimestamp($current->end_date),
        ])->save();
    }

    /** Drops the pending switch in Stripe (if any) and locally. */
    public function cancelPendingSwitch(): void
    {
        if ($this->hasPendingSwitch()) {
            $this->releaseSchedule($this->stripe_schedule_id);
            $this->clearPendingSwitch();
        }
    }

    /** The id of the schedule controlling this subscription in Stripe, if any. */
    public function stripeScheduleId(): ?string
    {
        $schedule = $this->asStripeSubscription()->schedule;

        return is_string($schedule) ? $schedule : $schedule?->id;
    }

    private function releaseSchedule(string $scheduleId): void
    {
        try {
            Cashier::stripe()->subscriptionSchedules->release($scheduleId);
        } catch (InvalidRequestException $e) {
            report($e);
        }
    }
}
