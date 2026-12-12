<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (['community_centres', 'centre_floors'] as $table) {
            Schema::table($table, fn (Blueprint $blueprint) => $blueprint->json('special_prices')->nullable());
        }
    }

    public function down(): void
    {
        throw new RuntimeException('Special prices must be backed up before removing this column.');
    }
};
