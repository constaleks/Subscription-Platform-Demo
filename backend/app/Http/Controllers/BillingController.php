<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class BillingController extends Controller
{
    private const SUBSCRIPTION = 'default';

    /**
     * Starts a Stripe Checkout session for the Pro plan and returns its URL.
     * The local subscription row is created later by Cashier's webhook
     * (customer.subscription.created), not here.
     */
    public function checkout(Request $request): JsonResponse
    {
        $data = $request->validate([
            'interval' => ['required', Rule::in(['monthly', 'yearly'])],
        ]);

        $user = $request->user();

        // A second Checkout would create a second, parallel subscription in Stripe
        abort_if($user->subscription(self::SUBSCRIPTION)?->valid(), 409, 'You already have an active subscription.');

        $checkout = $user
            ->newSubscription(self::SUBSCRIPTION, config("plans.pro.stripe_price_{$data['interval']}"))
            ->checkout([
                'success_url' => $this->frontendUrl('/billing?checkout=success'),
                'cancel_url' => $this->frontendUrl('/billing?checkout=cancelled'),
            ]);

        return response()->json(['url' => $checkout->url]);
    }

    /**
     * Cancels at the end of the billing period: the user keeps Pro until then (grace period).
     */
    public function cancel(Request $request): UserResource
    {
        $user = $request->user();
        $subscription = $user->subscription(self::SUBSCRIPTION);

        abort_unless($subscription?->valid(), 409, 'You have no active subscription.');
        abort_if($subscription->onGracePeriod(), 409, 'Your subscription is already cancelled.');

        $subscription->cancel();

        return UserResource::make($user);
    }

    /**
     * Undoes a cancellation while the subscription is still in its grace period.
     */
    public function resume(Request $request): UserResource
    {
        $user = $request->user();
        $subscription = $user->subscription(self::SUBSCRIPTION);

        abort_unless($subscription?->onGracePeriod(), 409, 'Only a cancelled subscription that has not ended yet can be resumed.');

        $subscription->resume();

        return UserResource::make($user);
    }

    /**
     * Stripe-hosted page for updating the card and downloading invoices.
     */
    public function portal(Request $request): JsonResponse
    {
        $user = $request->user();

        abort_unless($user->hasStripeId(), 409, 'You have no billing account yet.');

        return response()->json(['url' => $user->billingPortalUrl($this->frontendUrl('/billing'))]);
    }

    private function frontendUrl(string $path): string
    {
        return rtrim(config('monitoring.frontend_url'), '/').$path;
    }
}
