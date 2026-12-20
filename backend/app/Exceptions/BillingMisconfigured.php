<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use RuntimeException;

/**
 * The Stripe prices in config/plans.php don't make sense. The detailed reason
 * goes to the log (and `php artisan billing:check`); users only see a 503.
 */
class BillingMisconfigured extends RuntimeException
{
    public function report(): void
    {
        Log::error('Billing misconfigured: '.$this->getMessage());
    }

    public function render(): JsonResponse
    {
        return response()->json(['message' => 'Billing is temporarily unavailable. Please try again later.'], 503);
    }
}
