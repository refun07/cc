<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('payment_receipts', function (Blueprint $table) {
            $table->string('external_reference')->nullable();
            $table->char('reference_key', 64)->nullable()->unique();
            $table->unsignedBigInteger('recorded_by')->nullable();
            $table->string('recorded_by_name')->nullable();
            $table->string('funds_held_by', 20)->nullable();
            $table->string('proof_path')->nullable();
            $table->string('proof_mime', 100)->nullable();
            $table->string('proof_name')->nullable();
            $table->char('proof_sha256', 64)->nullable();
        });
    }

    public function down(): void
    {
        throw new RuntimeException('Payment evidence requires a reviewed restore, not a destructive rollback.');
    }
};
