<?php

namespace Tests\Feature\Billing;

use App\Exceptions\BillingMisconfigured;
use App\Services\BillingPrices;
use Illuminate\Support\Facades\Log;
use Stripe\Price;
use Tests\TestCase;

/**
 * The messy configurations a real Stripe account can end up with. validate() is pure,
 * so every case runs on Price fixtures without the network.
 */
class BillingPricesTest extends TestCase
{
    private BillingPrices $prices;

    protected function setUp(): void
    {
        parent::setUp();

        $this->prices = new BillingPrices;
    }

    private function price(array $overrides = []): Price
    {
        return Price::constructFrom(array_replace_recursive([
            'id' => 'price_monthly',
            'object' => 'price',
            'active' => true,
            'currency' => 'eur',
            'product' => 'prod_pro',
            'type' => 'recurring',
            'unit_amount' => 900,
            'recurring' => ['interval' => 'month', 'interval_count' => 1],
        ], $overrides));
    }

    private function yearly(array $overrides = []): Price
    {
        return $this->price(array_replace_recursive([
            'id' => 'price_yearly',
            'unit_amount' => 9000,
            'recurring' => ['interval' => 'year'],
        ], $overrides));
    }

    private function assertMisconfigured(Price $monthly, Price $yearly, string $expected): void
    {
        try {
            $this->prices->validate($monthly, $yearly);
            $this->fail('Expected BillingMisconfigured.');
        } catch (BillingMisconfigured $e) {
            $this->assertStringContainsString($expected, $e->getMessage());
        }
    }

    public function test_a_valid_pair_passes(): void
    {
        Log::spy();

        $this->prices->validate($this->price(), $this->yearly());

        Log::shouldNotHaveReceived('warning');
        $this->addToAssertionCount(1);
    }

    public function test_a_product_id_instead_of_a_price_id_is_rejected(): void
    {
        $this->assertMisconfigured($this->price(['id' => 'prod_abc']), $this->yearly(), 'is not a Stripe price id');
    }

    public function test_a_product_id_in_config_is_rejected_before_calling_stripe(): void
    {
        config(['plans.pro.stripe_price_yearly' => 'prod_abc']);

        $this->expectException(BillingMisconfigured::class);
        $this->expectExceptionMessage('STRIPE_PRICE_PRO_YEARLY must be a Stripe price id');

        $this->prices->retrieve('yearly');
    }

    public function test_a_plain_amount_in_config_is_rejected_before_calling_stripe(): void
    {
        config(['plans.pro.stripe_price_monthly' => '9']);

        $this->expectException(BillingMisconfigured::class);

        $this->prices->retrieve('monthly');
    }

    public function test_an_inactive_price_is_rejected(): void
    {
        $this->assertMisconfigured($this->price(), $this->yearly(['active' => false]), 'archived');
    }

    public function test_a_one_off_price_is_rejected(): void
    {
        $oneOff = Price::constructFrom([...$this->price()->toArray(), 'type' => 'one_time', 'recurring' => null]);

        $this->assertMisconfigured($oneOff, $this->yearly(), 'one-off');
    }

    public function test_swapped_prices_are_detected(): void
    {
        $this->assertMisconfigured($this->yearly(), $this->price(), 'swapped?');
    }

    public function test_an_interval_count_other_than_one_is_rejected(): void
    {
        $this->assertMisconfigured($this->price(['recurring' => ['interval_count' => 3]]), $this->yearly(), 'every 3 month(s)');
    }

    public function test_a_currency_mismatch_is_rejected(): void
    {
        $this->assertMisconfigured($this->price(), $this->yearly(['currency' => 'usd']), 'one currency');
    }

    public function test_different_products_are_allowed_with_a_warning(): void
    {
        Log::spy();

        $this->prices->validate($this->price(['product' => 'prod_a']), $this->yearly(['product' => 'prod_b']));

        Log::shouldHaveReceived('warning')->once();
    }

    public function test_interval_of_maps_configured_prices(): void
    {
        config([
            'plans.pro.stripe_price_monthly' => 'price_m',
            'plans.pro.stripe_price_yearly' => 'price_y',
        ]);

        $this->assertSame('monthly', $this->prices->intervalOf('price_m'));
        $this->assertSame('yearly', $this->prices->intervalOf('price_y'));
        $this->assertNull($this->prices->intervalOf('price_other'));
        $this->assertNull($this->prices->intervalOf(null));
    }
}
