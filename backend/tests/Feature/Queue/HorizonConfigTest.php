<?php

namespace Tests\Feature\Queue;

use App\Jobs\CheckMonitorJob;
use ReflectionProperty;
use Tests\TestCase;

class HorizonConfigTest extends TestCase
{
    public function test_every_queue_the_app_uses_has_a_supervisor(): void
    {
        $watched = collect(config('horizon.defaults'))->pluck('queue')->flatten();

        // A job on a queue no supervisor works just waits forever, without any error
        foreach (['checks-high', 'checks-low', 'notifications', 'broadcasts', 'default'] as $queue) {
            $this->assertContains($queue, $watched, "No Horizon supervisor works the '{$queue}' queue.");
        }
    }

    public function test_retry_after_outlasts_every_job_timeout(): void
    {
        $timeouts = collect(config('horizon.defaults'))->pluck('timeout')
            ->push((new ReflectionProperty(CheckMonitorJob::class, 'timeout'))->getDefaultValue());

        $this->assertGreaterThan($timeouts->max(), config('queue.connections.redis.retry_after'));
    }

    public function test_wait_thresholds_match_worker_pools(): void
    {
        $pools = collect(config('horizon.defaults'))
            ->map(fn (array $supervisor) => $supervisor['connection'].':'.implode(',', $supervisor['queue']));

        foreach (array_keys(config('horizon.waits')) as $pool) {
            $this->assertContains($pool, $pools, "Wait threshold '{$pool}' matches no worker pool, so it never applies.");
        }
    }
}
