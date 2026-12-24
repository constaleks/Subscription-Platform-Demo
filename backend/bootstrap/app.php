<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Stripe\Exception\ApiErrorException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();

        // Trust only the immediate caller (the Kubernetes Gateway) for client IP and scheme, never the host.
        // '*' would trust every X-Forwarded-For hop and let a client pick its own IP.
        $middleware->trustProxies(at: 'REMOTE_ADDR', headers: Request::HEADER_X_FORWARDED_FOR | Request::HEADER_X_FORWARDED_PROTO);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // Stripe outages and unexpected API errors: logged in full, a generic message for the user
        $exceptions->render(function (ApiErrorException $e, Request $request) {
            if ($request->is('api/*')) {
                return response()->json(['message' => 'The payment provider returned an error. Please try again later.'], 502);
            }
        });
    })
    ->withBroadcasting(
        __DIR__.'/../routes/channels.php',
        ['prefix' => 'api', 'middleware' => ['api', 'auth:sanctum']],
    )->create();
