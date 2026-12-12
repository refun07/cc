<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        foreach (['community_centres', 'centre_floors'] as $table) Schema::table($table, fn (Blueprint $blueprint) => $blueprint->json('bill_items')->nullable());
        Schema::table('bookings', fn (Blueprint $table) => $table->json('bill_breakdown')->nullable());
        Schema::table('centre_decorators', fn (Blueprint $table) => $table->json('estimate_items')->nullable());
    }
    public function down(): void { throw new RuntimeException('Back up bill snapshots before destructive rollback.'); }
};
