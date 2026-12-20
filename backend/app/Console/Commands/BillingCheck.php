<?php

namespace App\Console\Commands;

use App\Exceptions\BillingMisconfigured;
use App\Services\BillingPrices;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Stripe\Price;

#[Signature('billing:check')]
#[Description('Check that the Stripe prices configured for the Pro plan exist and make sense')]
class BillingCheck extends Command
{
    public function handle(BillingPrices $prices): int
    {
        $rows = [];
        $loaded = [];

        foreach (BillingPrices::INTERVALS as $interval) {
            try {
                $price = $loaded[$interval] = $prices->retrieve($interval, fresh: true);
                $rows[] = $this->row($interval, $price, $prices);
            } catch (BillingMisconfigured $e) {
                $rows[] = [$interval, $prices->priceId($interval) ?: '(not set)', '-', '-', '-', '-', '-'];
                $this->table(['Interval', 'Price', 'Product', 'Amount', 'Currency', 'Billed every', 'Active'], $rows);
                $this->error($e->getMessage());

                return self::FAILURE;
            }
        }

        $this->table(['Interval', 'Price', 'Product', 'Amount', 'Currency', 'Billed every', 'Active'], $rows);

        try {
            $prices->validate($loaded['monthly'], $loaded['yearly']);
        } catch (BillingMisconfigured $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        }

        if ($prices->productOf($loaded['monthly']) !== $prices->productOf($loaded['yearly'])) {
            $this->warn('The two prices belong to different products. Switching works, but invoices will show two product names.');
        }

        $this->info('Billing configuration looks good.');

        return self::SUCCESS;
    }

    private function row(string $interval, Price $price, BillingPrices $prices): array
    {
        return [
            $interval,
            $price->id,
            $prices->productOf($price),
            $price->unit_amount !== null ? number_format($price->unit_amount / 100, 2) : '-',
            strtoupper((string) $price->currency),
            $price->recurring ? "{$price->recurring->interval_count} {$price->recurring->interval}" : 'one-off',
            $price->active ? 'yes' : 'no',
        ];
    }
}
