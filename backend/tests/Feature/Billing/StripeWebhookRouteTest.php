<?php

namespace Tests\Feature\Billing;

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Bootstrap\LoadConfiguration;
use Laravel\Cashier\Cashier;
use Tests\TestCase;

/**
 * Cashier checks signatures only when a webhook secret is set, so production without one has no webhook route.
 */
class StripeWebhookRouteTest extends TestCase
{
    protected function tearDown(): void
    {
        parent::tearDown();

        Cashier::$registersRoutes = true;
    }

    public function test_production_without_a_secret_has_no_webhook_route(): void
    {
        $this->bootInProduction(webhookSecret: null);

        $this->postJson('/stripe/webhook', ['type' => 'customer.subscription.deleted'])->assertNotFound();
    }

    public function test_production_with_a_secret_rejects_unsigned_webhooks(): void
    {
        $this->bootInProduction(webhookSecret: 'whsec_test');

        $this->withHeader('Stripe-Signature', 't=1,v1=forged')
            ->postJson('/stripe/webhook', ['type' => 'customer.subscription.deleted'])
            ->assertForbidden();
    }

    private function bootInProduction(?string $webhookSecret): void
    {
        $app = require Application::inferBasePath().'/bootstrap/app.php';

        // Providers read these during registration, so they must be set before that step
        $app->afterBootstrapping(LoadConfiguration::class, function (Application $app) use ($webhookSecret) {
            $app->detectEnvironment(fn () => 'production');
            $app['config']->set('cashier.webhook.secret', $webhookSecret);
        });

        $app->make(Kernel::class)->bootstrap();

        $this->app = $app;
    }
}
