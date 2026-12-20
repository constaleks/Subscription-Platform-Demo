<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('app:dispatch-due-monitors')
    ->everyMinute()
    ->withoutOverlapping(5);

// Feeds the metrics graphs in the Horizon dashboard
Schedule::command('horizon:snapshot')->everyFiveMinutes();