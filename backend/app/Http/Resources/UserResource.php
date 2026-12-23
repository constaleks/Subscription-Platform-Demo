<?php

namespace App\Http\Resources;

use App\Services\BillingPrices;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $plan = $this->plan();
 
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'email_verified_at' => $this->email_verified_at,
            'plan' => [
                'key' => $plan->value,
                'max_monitors' => $plan->maxMonitors(),
                'allowed_intervals' => $plan->allowedIntervals(),
                'retention_days' => $plan->retentionDays(),
            ],
            'subscription' => $this->subscriptionSummary(),
            'monitors_count' => $this->monitors()->count(),
            'status_page' => $this->statusPage?->only(['slug', 'is_published']),
        ];
    }

    private function subscriptionSummary(): ?array
    {
        $subscription = $this->subscription('default');

        if (! $subscription?->valid()) {
            return null;
        }

        $prices = app(BillingPrices::class);
        $interval = $prices->intervalOf($subscription->stripe_price);

        return [
            'interval' => $interval,
            'on_grace_period' => $subscription->onGracePeriod(),
            'ends_at' => $subscription->ends_at,
            'switchable' => $interval !== null && $subscription->hasSinglePrice(),
            'pending_switch' => $subscription->hasPendingSwitch() ? [
                'interval' => $prices->intervalOf($subscription->scheduled_price),
                'effective_at' => $subscription->scheduled_at,
            ] : null,
        ];
    }
}
