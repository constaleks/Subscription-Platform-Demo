<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserResource;
use App\Models\Subscription;
use App\Models\User;
use App\Services\BillingPrices;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Laravel\Cashier\Cashier;
use Laravel\Cashier\Exceptions\IncompletePayment;
use Stripe\Exception\CardException;

class BillingController extends Controller
{
    private const SUBSCRIPTION = 'default';

    private const PREVIEW_TTL_SECONDS = 900;

    public function __construct(private readonly BillingPrices $prices) {}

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

        // A clear 503 instead of a raw Stripe error when the prices are misconfigured
        $this->prices->validated();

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

        // A subscription controlled by a schedule shouldn't be updated underneath it
        $subscription->cancelPendingSwitch();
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

    /**
     * What switching to the other interval would do, with the exact amount for an immediate switch.
     */
    public function switchPreview(Request $request): JsonResponse
    {
        $target = $this->validateTarget($request);
        $subscription = $this->switchableSubscription($request->user(), $target);
        $this->guardAgainstForeignSchedule($subscription);
        $prices = $this->prices->validated();
        $resumes = $subscription->onGracePeriod();

        if ($target === 'yearly') {
            $prorationDate = now()->getTimestamp();
            $invoice = $subscription->previewSwapAndInvoice($prices['yearly']->id, $prorationDate);

            $credit = collect($invoice->lines->data)
                ->filter(fn ($line) => $line->amount < 0)
                ->sum(fn ($line) => -$line->amount);

            return response()->json([
                'type' => 'immediate',
                'amount_due' => $invoice->amount_due,
                'currency' => $invoice->currency,
                'formatted' => Cashier::formatAmount($invoice->amount_due, $invoice->currency),
                'price_formatted' => Cashier::formatAmount($prices['yearly']->unit_amount, $prices['yearly']->currency),
                'credit_formatted' => $credit > 0 ? Cashier::formatAmount($credit, $invoice->currency) : null,
                'proration_date' => $prorationDate,
                'resumes_subscription' => $resumes,
            ]);
        }

        return response()->json([
            'type' => 'scheduled',
            'effective_at' => $subscription->currentPeriodEnd(),
            'price_formatted' => Cashier::formatAmount($prices['monthly']->unit_amount, $prices['monthly']->currency),
            'resumes_subscription' => $resumes,
        ]);
    }

    /**
     * Monthly - yearly: now, prorated, charged immediately (and rolled back if the charge fails).
     * Yearly - monthly: scheduled for the end of the current yearly period.
     */
    public function switch(Request $request): JsonResponse|UserResource
    {
        $target = $this->validateTarget($request);
        $request->validate([
            'proration_date' => ['nullable', 'integer'],
            'confirm_resume' => ['nullable', 'boolean'],
        ]);

        $user = $request->user();
        $subscription = $this->switchableSubscription($user, $target);

        abort_if(
            $subscription->onGracePeriod() && ! $request->boolean('confirm_resume'),
            409,
            'Switching will resume your cancelled subscription. Please confirm.',
        );

        $prorationDate = $request->integer('proration_date') ?: now()->getTimestamp();

        abort_if(
            $target === 'yearly'
                && ($prorationDate > now()->getTimestamp() || $prorationDate < now()->getTimestamp() - self::PREVIEW_TTL_SECONDS),
            409,
            'This price preview has expired. Please review the amount again.',
        );

        $this->guardAgainstForeignSchedule($subscription);
        $prices = $this->prices->validated();

        if ($target === 'yearly') {
            try {
                // swap() also clears cancel_at_period_end, so a confirmed resume needs no extra call
                $subscription->errorIfPaymentFails()->swapAndInvoice($prices['yearly']->id, [
                    'proration_date' => $prorationDate,
                ]);
            } catch (CardException|IncompletePayment) {
                return response()->json(['message' => "Payment failed. You're still on the monthly plan."], 402);
            }

            return UserResource::make($user->refresh());
        }

        $resumed = false;

        if ($subscription->onGracePeriod()) {
            // A schedule can't be put on top of a subscription that is set to cancel
            $subscription->resume();
            $resumed = true;
        }

        try {
            $subscription->scheduleSwitch($prices['monthly']->id);
        } catch (\Throwable $e) {
            if ($resumed) {
                $subscription->cancel();
            }

            throw $e;
        }

        return UserResource::make($user->refresh());
    }

    /**
     * Keeps the current interval by dropping a scheduled switch.
     */
    public function cancelSwitch(Request $request): UserResource
    {
        $user = $request->user();
        $subscription = $user->subscription(self::SUBSCRIPTION);

        abort_unless($subscription?->valid() && $subscription->hasPendingSwitch(), 409, 'There is no scheduled plan switch.');

        $subscription->cancelPendingSwitch();

        return UserResource::make($user->refresh());
    }

    private function validateTarget(Request $request): string
    {
        return $request->validate([
            'interval' => ['required', Rule::in(BillingPrices::INTERVALS)],
        ])['interval'];
    }

    /**
     * The local guards shared by the preview and the switch. They run before any Stripe call.
     */
    private function switchableSubscription(User $user, string $target): Subscription
    {
        /** @var Subscription|null $subscription */
        $subscription = $user->subscription(self::SUBSCRIPTION);

        abort_unless($subscription?->valid(), 409, 'You have no active subscription.');
        abort_if($subscription->hasMultiplePrices(), 409, 'Plan switching is unavailable for your subscription. Please contact support.');

        $current = $this->prices->intervalOf($subscription->stripe_price);

        abort_if($current === null, 409, 'Plan switching is unavailable for your subscription. Please contact support.');
        abort_if($subscription->hasPendingSwitch(), 409, 'A switch to monthly is already scheduled.');
        abort_if($current === $target, 409, "You're already on the {$target} plan.");

        return $subscription;
    }

    private function guardAgainstForeignSchedule(Subscription $subscription): void
    {
        abort_if(
            $subscription->stripeScheduleId() !== null,
            409,
            'Your subscription has changes scheduled outside the app. Please contact support.',
        );
    }

    private function frontendUrl(string $path): string
    {
        return rtrim(config('monitoring.frontend_url'), '/').$path;
    }
}
