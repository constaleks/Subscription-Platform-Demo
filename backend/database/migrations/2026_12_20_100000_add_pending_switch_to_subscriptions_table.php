<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->string('stripe_schedule_id')->nullable()->unique();
            $table->string('scheduled_price')->nullable();
            $table->timestamp('scheduled_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->dropUnique(['stripe_schedule_id']);
            $table->dropColumn(['stripe_schedule_id', 'scheduled_price', 'scheduled_at']);
        });
    }
};
