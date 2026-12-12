<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        foreach (['community_centres', 'centre_floors'] as $table) {
            Schema::table($table, function (Blueprint $table) {
                $table->decimal('morning_price', 12, 2)->nullable();
                $table->decimal('evening_price', 12, 2)->nullable();
            });
        }
    }

    public function down(): void
    {
        foreach (['community_centres', 'centre_floors'] as $table) {
            Schema::table($table, fn (Blueprint $table) => $table->dropColumn(['morning_price', 'evening_price']));
        }
    }
};
