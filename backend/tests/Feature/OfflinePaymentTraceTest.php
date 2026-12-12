<?php

namespace Tests\Feature;

use App\Models\{Booking, CommunityCentre, Payment, PaymentReceipt, User};
use App\Services\SettlementService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class OfflinePaymentTraceTest extends TestCase
{
    use RefreshDatabase;

    private function actor(string $role, array $extra = []): User
    {
        return User::factory()->create($extra + ['role' => $role, 'status' => 'active', 'api_token' => Str::random(72)]);
    }

    private function booking(?User $owner = null, string $area = '5'): Booking
    {
        $centre = CommunityCentre::create(['name' => 'Synthetic trace centre', 'slug' => Str::random(12), 'area' => 'QA', 'working_area' => $area, 'owner_id' => $owner?->id, 'status' => 'active']);
        return Booking::create(['booking_no' => 'TRACE-'.Str::random(12), 'centre_id' => $centre->id,
            'customer_name' => 'Synthetic QA', 'customer_phone' => '01800000000', 'event_date' => today()->addMonth(),
            'session_type' => 'full_day', 'total_amount' => 1000, 'due_amount' => 1000, 'status' => 'payment_pending']);
    }

    private function fields(Booking $booking, string $method = 'Bank Transfer', string $reference = 'QA-BANK-123'): array
    {
        return ['booking_no' => $booking->booking_no, 'payment_method' => $method, 'external_reference' => $reference, 'request_key' => (string) Str::uuid()];
    }

    public function test_bank_slip_reference_actor_history_and_private_download_are_saved(): void
    {
        Storage::fake('local');$admin = $this->actor('admin');$booking = $this->booking();
        $payload = $this->fields($booking) + ['proof' => UploadedFile::fake()->createWithContent('bank-slip.pdf', "%PDF-1.4\nSynthetic bank slip\n%%EOF")];
        $this->withToken($admin->api_token)->post('/api/operations/payments/offline', $payload, ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('data.status', 'confirmed');
        $receipt = PaymentReceipt::firstOrFail();
        $this->assertSame('QA-BANK-123', $receipt->external_reference);
        $this->assertEquals($admin->id, $receipt->recorded_by);
        $this->assertSame($admin->name, $receipt->recorded_by_name);
        $this->assertSame('centre', $receipt->funds_held_by);
        Storage::disk('local')->assertExists($receipt->proof_path);
        $this->getJson('/api/bookings/'.$booking->booking_no.'/payment-history')->assertOk()
            ->assertJsonPath('data.0.external_reference', 'QA-BANK-123')->assertJsonPath('data.0.has_proof', true)
            ->assertJsonPath('data.0.recorded_by_name', $admin->name)->assertDontSee('proof_path');
        $this->get('/api/payments/receipts/'.$receipt->id.'/proof')->assertOk()->assertHeader('Content-Type', 'application/pdf')->assertHeader('Cache-Control', 'no-store, private');
        $this->withToken($this->actor('customer')->api_token)->get('/api/payments/receipts/'.$receipt->id.'/proof')->assertForbidden();
        $this->getJson('/api/bookings/'.$booking->booking_no.'/payment-history')->assertForbidden();
        $this->assertContains($this->get('/storage/payment-proofs/'.basename($receipt->proof_path))->getStatusCode(), [403, 404]);
    }

    public function test_duplicate_reference_and_changed_retry_cannot_credit_twice(): void
    {
        $admin = $this->actor('admin');$booking = $this->booking();$fields = $this->fields($booking, 'bKash', 'QA-BKASH-AB12');
        $this->withToken($admin->api_token)->postJson('/api/operations/payments/offline', $fields)->assertOk();
        $this->postJson('/api/operations/payments/offline', $fields)->assertOk();
        $this->postJson('/api/operations/payments/offline', array_merge($fields, ['external_reference' => 'OTHER']))->assertUnprocessable();
        $other = $this->booking();
        $this->postJson('/api/operations/payments/offline', $this->fields($other, 'bKash', ' qa-bkash-ab12 '))->assertUnprocessable()->assertJsonValidationErrors('external_reference');
        $this->assertDatabaseCount('payment_receipts', 1);
        $this->assertEquals(0, $other->fresh()->paid_amount);
        $this->assertEquals(1000, $booking->fresh()->paid_amount);
    }

    public function test_reference_required_and_invalid_file_is_rejected_before_recording(): void
    {
        $admin = $this->actor('admin');$booking = $this->booking();
        $this->withToken($admin->api_token)->postJson('/api/operations/payments/offline', $this->fields($booking, 'bKash', ''))->assertUnprocessable()->assertJsonValidationErrors('external_reference');
        $this->post('/api/operations/payments/offline', $this->fields($booking) + ['proof' => UploadedFile::fake()->createWithContent('slip.pdf', '<script>bad</script>')], ['Accept'=>'application/json'])->assertUnprocessable()->assertJsonValidationErrors('proof');
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_manual_collections_are_scoped_and_centre_held_bkash_is_not_paid_out_again(): void
    {
        $owner = $this->actor('owner');$booking = $this->booking($owner);
        foreach (['customer', 'staff', 'waste_partner'] as $role) $this->withToken($this->actor($role)->api_token)->postJson('/api/operations/payments/offline', $this->fields($booking))->assertForbidden();
        $this->withToken($this->actor('area_admin', ['area_scope'=>'6'])->api_token)->postJson('/api/operations/payments/offline', $this->fields($booking))->assertForbidden();
        $this->withToken($this->actor('caretaker', ['caretaker_centre_id'=>$booking->centre_id])->api_token)->postJson('/api/operations/payments/offline', $this->fields($booking))->assertForbidden();
        $caretaker = $this->actor('caretaker', ['caretaker_centre_id'=>$booking->centre_id, 'coordinator_permissions'=>['bookings.view','bookings.create']]);
        $this->withToken($caretaker->api_token)->postJson('/api/operations/payments/offline', $this->fields($booking,'bKash','QA-MANUAL-BKASH'))->assertOk();
        $this->assertSame(0, app(SettlementService::class)->preview($booking->centre)['items_count']);
        $this->withToken($owner->api_token)->postJson('/api/owner/settlements', [])->assertUnprocessable();
        $this->assertDatabaseCount('settlements', 0);
    }

    public function test_installment_history_keeps_old_transaction_and_reference_with_legacy_fallback(): void
    {
        $owner = $this->actor('owner');$booking = $this->booking($owner);
        Payment::create(['booking_id'=>$booking->id,'payment_method'=>'Bank Transfer','transaction_id'=>'LEGACY-ORIGINAL-TXN','amount'=>200,'status'=>'paid','paid_at'=>now()]);
        $booking->update(['paid_amount'=>200,'due_amount'=>800]);
        $first = $this->fields($booking,'Bank Transfer','QA-DEPOSIT-1') + ['custom_payment_amount'=>300];
        $this->withToken($owner->api_token)->postJson('/api/owner/payments/offline',$first)->assertOk();
        $old = PaymentReceipt::where('external_reference','QA-DEPOSIT-1')->firstOrFail()->getRawOriginal();
        $this->postJson('/api/owner/payments/offline',$this->fields($booking,'bKash','QA-DEPOSIT-2'))->assertOk();
        $this->assertSame($old, PaymentReceipt::where('external_reference','QA-DEPOSIT-1')->firstOrFail()->getRawOriginal());
        $this->getJson('/api/bookings/'.$booking->booking_no.'/payment-history')->assertOk()->assertJsonCount(3,'data')
            ->assertJsonPath('data.0.transaction_id','LEGACY-ORIGINAL-TXN')->assertJsonPath('data.0.external_reference',null)
            ->assertJsonPath('data.1.external_reference','QA-DEPOSIT-1')->assertJsonPath('data.2.external_reference','QA-DEPOSIT-2');
    }

    public function test_admin_can_find_external_reference_and_export_it_without_changing_amounts(): void
    {
        $admin = $this->actor('admin');$booking = $this->booking();
        $this->withToken($admin->api_token)->postJson('/api/operations/payments/offline',$this->fields($booking))->assertOk();
        $this->getJson('/api/admin/payments?reference=QA-BANK-123')->assertOk()->assertJsonCount(1,'data')->assertJsonPath('data.0.external_reference','QA-BANK-123')->assertJsonPath('totals.amount',1000);
        $this->getJson('/api/admin/payments?reference=missing')->assertOk()->assertJsonCount(0,'data')->assertJsonPath('totals.amount',0);
        $response=$this->get('/api/admin/export/payments');$response->assertOk();
        $this->assertStringContainsString('QA-BANK-123',$response->getContent());
        $this->assertStringContainsString('External reference',$response->getContent());
    }
}
