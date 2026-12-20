<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Laravel\Cashier\Cashier;

#[Signature('billing:test-clock {user : User id or email}')]
#[Description('Local only: attach a user to a fresh Stripe customer on a Test Clock, so billing periods can be fast-forwarded')]
class BillingTestClock extends Command
{
    public function handle(): int
    {
        if (! app()->isLocal()) {
            $this->error('This command only runs when APP_ENV=local.');

            return self::FAILURE;
        }

        if (! str_starts_with((string) config('cashier.secret'), 'sk_test_')) {
            $this->error('Test clocks need a test-mode Stripe key (sk_test_...).');

            return self::FAILURE;
        }

        $arg = $this->argument('user');
        $user = User::query()->where(is_numeric($arg) ? 'id' : 'email', $arg)->first();

        if (! $user) {
            $this->error("No user found for \"{$arg}\".");

            return self::FAILURE;
        }

        if ($user->subscriptions()->exists()) {
            $this->error('This user already has subscription rows. Use a user without any subscription history, so Checkout starts clean.');

            return self::FAILURE;
        }

        $stripe = Cashier::stripe();

        $clock = $stripe->testHelpers->testClocks->create([
            'frozen_time' => now()->getTimestamp(),
            'name' => "User #{$user->id}",
        ]);

        // A new customer: an existing one can't be moved onto a test clock
        $customer = $stripe->customers->create([
            'email' => $user->email,
            'name' => $user->name,
            'test_clock' => $clock->id,
            'metadata' => ['user_id' => $user->id],
        ]);

        $user->forceFill(['stripe_id' => $customer->id])->save();

        $this->info("Test clock {$clock->id} created and customer {$customer->id} attached to user #{$user->id}.");
        $this->line('Next: subscribe through the app, then advance the clock in Stripe Dashboard → Billing → Test clocks.');

        return self::SUCCESS;
    }
}
