<?php

namespace App\Http\Resources;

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
        ];
    }

    private function subscriptionSummary(): ?array
    {
        $subscription = $this->subscription('default');

        if (! $subscription?->valid()) {
            return null;
        }

        $interval = array_search($subscription->stripe_price, [
            'monthly' => config('plans.pro.stripe_price_monthly'),
            'yearly' => config('plans.pro.stripe_price_yearly'),
        ], true);

        return [
            'interval' => $interval ?: null,
            'on_grace_period' => $subscription->onGracePeriod(),
            'ends_at' => $subscription->ends_at,
        ];
    }
}
