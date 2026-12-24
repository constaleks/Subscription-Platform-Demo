<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

/**
 * Behind the Gateway every request arrives from the proxy's IP: rate limits must count the real client.
 */
class TrustedProxiesTest extends TestCase
{
    use RefreshDatabase;

    private const GATEWAY_IP = '10.0.0.2';

    public function test_login_limit_counts_each_client_separately(): void
    {
        $this->failLogins(6, from: '203.0.113.10');

        $this->attemptLogin(from: '203.0.113.10')->assertTooManyRequests();
        $this->attemptLogin(from: '203.0.113.20')->assertUnprocessable();
    }

    public function test_spoofed_forwarded_for_entries_are_ignored(): void
    {
        $this->failLogins(6, from: '203.0.113.10');

        // The Gateway appends the address it saw; anything before it was sent by the client
        $this->attemptLogin(from: '198.51.100.7, 203.0.113.10')->assertTooManyRequests();
    }

    private function failLogins(int $times, string $from): void
    {
        for ($i = 0; $i < $times; $i++) {
            $this->attemptLogin($from)->assertUnprocessable();
        }
    }

    private function attemptLogin(string $from): TestResponse
    {
        return $this->withServerVariables(['REMOTE_ADDR' => self::GATEWAY_IP])
            ->withHeader('X-Forwarded-For', $from)
            ->postJson('/api/v1/auth/login', ['email' => 'nobody@example.com', 'password' => 'wrong-password']);
    }
}
