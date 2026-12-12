<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('refund_applications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->unique()->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->foreignId('centre_id')->constrained('community_centres')->restrictOnDelete();
            $table->json('snapshot');
            $table->text('reason');
            $table->string('refund_method', 30);
            $table->text('account_number');
            $table->text('account_name')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        throw new RuntimeException('Back up refund applications before any destructive rollback.');
    }
};
