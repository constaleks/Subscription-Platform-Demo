<?php

namespace App\Providers;

use App\Models\Subscription;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Laravel\Cashier\Cashier;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // Without a secret Cashier accepts unsigned webhooks, so production drops the route instead
        if ($this->app->environment('production') && ! config('cashier.webhook.secret')) {
            Cashier::ignoreRoutes();
        }
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Cashier::useSubscriptionModel(Subscription::class);

        // Named, so it has its own counter: plain throttle:N,M shares one per IP with login
        RateLimiter::for('status-page', fn (Request $request) => Limit::perMinute(120)->by($request->ip()));
    }
}
