<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\MonitorController;
use App\Http\Controllers\MonitorCheckController;
use App\Http\Controllers\MonitorIncidentController;
use App\Http\Controllers\MonitorStatsController;
use App\Http\Controllers\BillingController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\IncidentController;
use App\Http\Controllers\MonitorPerformanceController;
use App\Http\Controllers\PublicStatusPageController;
use App\Http\Controllers\StatusPageController;

Route::prefix('v1')->group(function () {
    Route::get('public/status-pages/{slug}', PublicStatusPageController::class)
        ->where('slug', '[a-z0-9-]+')
        ->middleware('throttle:status-page');

    Route::prefix('auth')->group(function () {
        Route::post('register', [AuthController::class, 'register'])->middleware('throttle:10,1');
        Route::post('login', [AuthController::class, 'login'])->middleware('throttle:6,1');

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::get('/me', [AuthController::class, 'me']);
        });
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('dashboard', DashboardController::class);
        Route::get('incidents', [IncidentController::class, 'index']);

        Route::apiResource('monitors', MonitorController::class);
        Route::apiSingleton('status-page', StatusPageController::class)->creatable();

        Route::prefix('monitors/{monitor}')->group(function () {
            Route::post('pause', [MonitorController::class, 'pause']);
            Route::post('resume', [MonitorController::class, 'resume']);

            Route::get('checks', [MonitorCheckController::class, 'index']);
            Route::get('incidents', [MonitorIncidentController::class, 'index']);
            Route::get('stats', MonitorStatsController::class);
            Route::get('performance', MonitorPerformanceController::class);
        });

        Route::prefix('billing')->middleware('throttle:10,1')->group(function () {
            Route::post('checkout', [BillingController::class, 'checkout']);
            Route::post('cancel', [BillingController::class, 'cancel']);
            Route::post('resume', [BillingController::class, 'resume']);
            Route::post('portal', [BillingController::class, 'portal']);

            Route::get('switch-preview', [BillingController::class, 'switchPreview']);
            Route::post('switch', [BillingController::class, 'switch']);
            Route::delete('switch', [BillingController::class, 'cancelSwitch']);
        });
    });
});