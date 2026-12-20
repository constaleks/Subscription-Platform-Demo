<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use App\Enums\ErrorType;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Builder;
use Carbon\CarbonInterface;
use Carbon\CarbonInterval;

#[Fillable(['monitor_id', 'started_at', 'resolved_at', 'error_type', 'error_message', 'down_notified_at', 'recovery_notified_at'])]
class Incident extends Model
{
    public $timestamps = false;

    protected function casts(): array
    {
        return [
            'error_type' => ErrorType::class,
            'started_at' => 'datetime',
            'resolved_at' => 'datetime',
            'down_notified_at' => 'datetime',
            'recovery_notified_at' => 'datetime',
        ];
    }
 
    public function monitor(): BelongsTo
    {
        return $this->belongsTo(Monitor::class);
    }
 
    public function scopeOpen(Builder $query): Builder
    {
        return $query->whereNull('resolved_at');
    }

    /** Ongoing at some point after $from (and before $to, when given). Open incidents last until now. */
    public function scopeOverlapping(Builder $query, CarbonInterface $from, ?CarbonInterface $to = null): Builder
    {
        return $query
            ->where(fn (Builder $query) => $query->whereNull('resolved_at')->orWhere('resolved_at', '>', $from))
            ->when($to, fn (Builder $query) => $query->where('started_at', '<', $to));
    }

    /** Seconds from start to resolution; for an open incident, until now */
    public function durationSeconds(): int
    {
        $end = $this->resolved_at ?? now();

        return (int) abs($end->diffInSeconds($this->started_at));
    }

    /** "5m 10s" or "2h 3m" for an open incident, the time since it started */
    public function durationForHumans(): string
    {
        return CarbonInterval::seconds($this->durationSeconds())->cascade()->forHumans(['parts' => 2, 'short' => true]);
    }
}
