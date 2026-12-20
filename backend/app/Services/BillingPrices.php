<?php

namespace App\Services;

use App\Exceptions\BillingMisconfigured;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Laravel\Cashier\Cashier;
use Stripe\Exception\ApiErrorException;
use Stripe\Price;

class BillingPrices
{
    public const INTERVALS = ['monthly', 'yearly'];

    private const STRIPE_INTERVAL = ['monthly' => 'month', 'yearly' => 'year'];

    public function priceId(string $interval): ?string
    {
        return config("plans.pro.stripe_price_{$interval}");
    }

    /* "monthly" || "yearly" || null */
    public function intervalOf(?string $priceId): ?string
    {
        if ($priceId === null) {
            return null;
        }

        foreach (self::INTERVALS as $interval) {
            if ($this->priceId($interval) === $priceId) {
                return $interval;
            }
        }

        return null;
    }

    /**
     * Both prices, fetched from Stripe and validated.
     *
     * @return array{monthly: Price, yearly: Price}
     *
     * @throws BillingMisconfigured
     */
    public function validated(bool $fresh = false): array
    {
        $prices = [
            'monthly' => $this->retrieve('monthly', $fresh),
            'yearly' => $this->retrieve('yearly', $fresh),
        ];

        $this->validate($prices['monthly'], $prices['yearly']);

        return $prices;
    }

    /** @throws BillingMisconfigured */
    public function retrieve(string $interval, bool $fresh = false): Price
    {
        $id = (string) $this->priceId($interval);
        $variable = 'STRIPE_PRICE_PRO_'.strtoupper($interval);

        if (! str_starts_with($id, 'price_')) {
            throw new BillingMisconfigured(
                $id === ''
                    ? "{$variable} is not set."
                    : "{$variable} must be a Stripe price id (price_...), got \"{$id}\". A prod_... id is the product, not its price."
            );
        }

        if ($fresh) {
            Cache::forget("billing:price:{$id}");
        }

        try {
            $data = Cache::remember("billing:price:{$id}", now()->addMinutes(10), function () use ($id) {
                return Cashier::stripe()->prices->retrieve($id)->toArray();
            });
        } catch (ApiErrorException $e) {
            throw new BillingMisconfigured("{$variable} ({$id}) could not be loaded from Stripe: {$e->getMessage()}", previous: $e);
        }

        return Price::constructFrom($data);
    }

    /**
     * Pure check of a price pair, so tests can run it on Price::constructFrom() fixtures.
     *
     * @throws BillingMisconfigured
     */
    public function validate(Price $monthly, Price $yearly): void
    {
        foreach (['monthly' => $monthly, 'yearly' => $yearly] as $interval => $price) {
            $label = "The {$interval} price ({$price->id})";

            if (! str_starts_with((string) $price->id, 'price_')) {
                throw new BillingMisconfigured("{$label} is not a Stripe price id.");
            }

            if (! $price->active) {
                throw new BillingMisconfigured("{$label} is archived (inactive) in Stripe.");
            }

            if ($price->type !== 'recurring' || ! $price->recurring) {
                throw new BillingMisconfigured("{$label} is a one-off price, not a recurring one.");
            }

            $expected = self::STRIPE_INTERVAL[$interval];
            $actual = $price->recurring->interval;
            $count = $price->recurring->interval_count ?? 1;

            if ($actual !== $expected || $count !== 1) {
                $hint = $actual === self::STRIPE_INTERVAL[$interval === 'monthly' ? 'yearly' : 'monthly'] && $count === 1
                    ? ' Are STRIPE_PRICE_PRO_MONTHLY and STRIPE_PRICE_PRO_YEARLY swapped?'
                    : '';

                throw new BillingMisconfigured("{$label} bills every {$count} {$actual}(s), expected every 1 {$expected}.{$hint}");
            }
        }

        if ($monthly->currency !== $yearly->currency) {
            throw new BillingMisconfigured(
                "The monthly price is in {$monthly->currency} and the yearly price in {$yearly->currency}. A Stripe customer can only be billed in one currency."
            );
        }

        if ($this->productOf($monthly) !== $this->productOf($yearly)) {
            Log::warning('Billing: the monthly and yearly prices belong to different Stripe products. Switching works, but invoices will show two product names.', [
                'monthly_product' => $this->productOf($monthly),
                'yearly_product' => $this->productOf($yearly),
            ]);
        }
    }

    public function productOf(Price $price): ?string
    {
        return is_string($price->product) ? $price->product : $price->product?->id;
    }
}
