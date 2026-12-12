<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\CommunityCentre;
use App\Models\PaymentReceipt;
use App\Models\User;
use App\Services\BookingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class OwnerSettlementRequestTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $owner;

    private CommunityCentre $centre;

    private Booking $booking;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::factory()->create(['role' => 'admin', 'api_token' => Str::random(72)]);
        $this->owner = User::factory()->create(['role' => 'owner', 'api_token' => Str::random(72)]);
        $this->centre = CommunityCentre::create(['owner_id' => $this->owner->id, 'name' => 'Request Centre',
            'slug' => 'request-centre', 'area' => 'QA', 'capacity' => 100, 'base_price' => 880, 'status' => 'active']);
        $this->booking = Booking::create(['booking_no' => 'REQUEST-TEST', 'centre_id' => $this->centre->id,
            'customer_name' => 'Test Customer', 'customer_phone' => '01911111111', 'event_date' => today()->addDays(10),
            'session_type' => 'full_day', 'total_amount' => 1000, 'service_charge' => 50, 'vat_amount' => 70,
            'advance_amount' => 300, 'paid_amount' => 0, 'due_amount' => 1000, 'status' => 'payment_pending']);
    }

    private function pay(string $method = 'Bank Transfer', float $amount = 1000): void
    {
        app(BookingService::class)->applyPayment($this->booking->fresh(), $method, 'custom', $amount);
    }

    private function requestSettlement(array $extra = [])
    {
        return $this->withToken($this->owner->api_token)->postJson('/api/owner/settlements',
            ['centre_id' => $this->centre->id] + $extra);
    }

    public function test_owner_requests_all_available_payments_and_admin_approves_then_records_payout(): void
    {
        $this->pay();
        $date = today()->subMonths(2)->toDateString();
        PaymentReceipt::query()->update(['paid_at' => $date.' 12:00:00']);
        $this->withToken($this->owner->api_token)->getJson('/api/owner/settlements')->assertOk()
            ->assertJsonPath('data.0.available.net_amount', 880)->assertJsonPath('data.0.available.period_start', $date);
        $id = $this->requestSettlement()->assertCreated()->assertJsonPath('data.net_amount', 880)
            ->assertJsonPath('data.status', 'pending')->assertJsonPath('data.created_by', $this->owner->id)->json('data.id');
        $this->assertDatabaseHas('app_notifications', ['user_id' => $this->admin->id, 'title' => 'Settlement requested', 'link' => '/admin/settlements']);
        $this->withToken($this->admin->api_token)->getJson('/api/admin/settlements?status=pending')->assertOk()
            ->assertJsonPath('data.0.id', $id)->assertJsonPath('data.0.creator.role', 'owner');
        $this->withToken($this->admin->api_token)->patchJson("/api/admin/settlements/$id", ['status' => 'approved'])
            ->assertOk()->assertJsonPath('data.status', 'approved');
        $this->withToken($this->owner->api_token)->getJson('/api/owner/accounting')->assertOk()
            ->assertJsonPath('settlements.0.status', 'approved')->assertJsonPath('settlements.0.centre.name', $this->centre->name);
        $this->assertDatabaseHas('app_notifications', ['user_id' => $this->owner->id, 'title' => 'Settlement approved']);
        $this->withToken($this->admin->api_token)->patchJson("/api/admin/settlements/$id", ['status' => 'paid'])
            ->assertUnprocessable();
        $this->withToken($this->admin->api_token)->patchJson("/api/admin/settlements/$id", ['status' => 'paid', 'payment_reference' => 'TEST-ONLY'])
            ->assertOk()->assertJsonPath('data.status', 'paid');
    }

    public function test_requested_receipts_cannot_be_requested_or_generated_again(): void
    {
        $this->pay();
        $this->requestSettlement()->assertCreated();
        $this->withToken($this->owner->api_token)->getJson('/api/owner/settlements')->assertOk()
            ->assertJsonPath('data.0.available.net_amount', 0)->assertJsonPath('data.0.awaiting_approval', 880);
        $this->requestSettlement()->assertUnprocessable();
        $this->withToken($this->admin->api_token)->postJson('/api/admin/settlements', ['centre_id' => $this->centre->id,
            'period_start' => today()->toDateString(), 'period_end' => today()->toDateString()])->assertUnprocessable();
        $this->assertDatabaseCount('settlements', 1);
        $this->assertDatabaseCount('settlement_items', 1);
    }

    public function test_each_centre_is_scoped_to_its_owner_and_customers_cannot_request_or_approve(): void
    {
        $this->pay();
        $other = User::factory()->create(['role' => 'owner', 'api_token' => Str::random(72)]);
        $foreign = CommunityCentre::create(['owner_id' => $other->id, 'name' => 'Other Centre', 'slug' => 'other',
            'area' => 'QA', 'capacity' => 100, 'base_price' => 100, 'status' => 'active']);
        $second = $foreign->replicate();
        $second->fill(['owner_id' => $this->owner->id, 'slug' => 'second', 'name' => 'Second Centre'])->save();
        $this->withToken($this->owner->api_token)->getJson('/api/owner/settlements')->assertOk()->assertJsonCount(2, 'data');
        $this->withToken($this->owner->api_token)->postJson('/api/owner/settlements', ['centre_id' => $foreign->id])->assertForbidden();
        $this->withToken($other->api_token)->postJson('/api/owner/settlements', ['centre_id' => $this->centre->id])->assertForbidden();
        $customer = User::factory()->create(['role' => 'customer', 'api_token' => Str::random(72)]);
        $this->withToken($customer->api_token)->getJson('/api/owner/settlements')->assertForbidden();
        $this->withToken($customer->api_token)->postJson('/api/owner/settlements', ['centre_id' => $this->centre->id])->assertForbidden();
        $id = $this->requestSettlement()->assertCreated()->json('data.id');
        $this->withToken($this->owner->api_token)->patchJson("/api/admin/settlements/$id", ['status' => 'approved'])->assertForbidden();
        $this->withToken($other->api_token)->getJson('/api/owner/accounting')->assertOk()->assertJsonCount(0, 'settlements');
    }

    public function test_owner_cannot_set_amounts_adjustments_dates_or_status(): void
    {
        $this->pay();
        $this->requestSettlement(['net_amount' => 999999, 'adjustment_amount' => 10000, 'status' => 'paid',
            'created_by' => $this->admin->id, 'period_start' => '2100-01-01', 'period_end' => '2100-01-02'])
            ->assertCreated()->assertJsonPath('data.net_amount', 880)->assertJsonPath('data.adjustment_amount', 0)
            ->assertJsonPath('data.status', 'pending')->assertJsonPath('data.created_by', $this->owner->id);
    }

    public function test_cash_only_and_empty_balances_cannot_be_requested(): void
    {
        $this->requestSettlement()->assertUnprocessable();
        $this->pay('Cash');
        $this->withToken($this->owner->api_token)->getJson('/api/owner/settlements')->assertOk()
            ->assertJsonPath('data.0.available.net_amount', 0);
        $this->requestSettlement()->assertUnprocessable();
        $this->assertDatabaseCount('settlements', 0);
    }

    public function test_mixed_cash_and_refunded_bank_receipts_match_preview_and_request(): void
    {
        $this->pay('Bank Transfer', 600);
        $this->pay('Cash', 400);
        app(BookingService::class)->refund($this->booking->fresh(), 200);
        $preview = $this->withToken($this->owner->api_token)->getJson('/api/owner/settlements')->assertOk()->json('data.0.available');
        $result = $this->requestSettlement()->assertCreated();
        $this->assertGreaterThan(0, $preview['net_amount']);
        $this->assertLessThanOrEqual(528, $preview['net_amount']);
        foreach (['gross_amount', 'net_amount', 'commission_amount', 'tax_amount'] as $field) {
            $result->assertJsonPath('data.'.$field, $preview[$field]);
        }
        $this->assertEquals(1, $result->json('data.items') ? count($result->json('data.items')) : 0);
    }

    public function test_preview_of_legacy_payments_is_read_only_and_matches_request(): void
    {
        $this->pay();
        PaymentReceipt::query()->delete();
        $this->withToken($this->owner->api_token)->getJson('/api/owner/settlements')->assertOk()
            ->assertJsonPath('data.0.available.net_amount', 880);
        $this->assertDatabaseCount('payment_receipts', 0);
        $this->assertDatabaseCount('settlements', 0);
        $this->assertDatabaseCount('app_notifications', 0);
        $this->requestSettlement()->assertCreated()->assertJsonPath('data.net_amount', 880);
        $this->assertDatabaseCount('payment_receipts', 1);
    }

    public function test_legacy_confirmed_installments_can_be_requested_without_reserving_payments_twice(): void
    {
        $this->pay('Bank Transfer', 400);
        $this->booking->update(['status' => 'confirmed']);
        $this->requestSettlement()->assertCreated()->assertJsonPath('data.net_amount', 352);
        $this->pay('Bank Transfer', 600);
        $this->withToken($this->owner->api_token)->getJson('/api/owner/settlements')->assertOk()
            ->assertJsonPath('data.0.available.net_amount', 528);
        $this->requestSettlement()->assertCreated()->assertJsonPath('data.net_amount', 528);
        $this->assertDatabaseCount('settlement_items', 2);
    }

    public function test_new_partial_collection_cannot_be_settled_until_full_payment_confirms_booking(): void
    {
        $this->pay('Bank Transfer', 400);
        $this->assertSame('payment_pending', $this->booking->fresh()->status);
        $this->requestSettlement()->assertUnprocessable();
        $this->assertDatabaseCount('settlements', 0);
        $this->pay('Bank Transfer', 600);
        $this->assertSame('confirmed', $this->booking->fresh()->status);
        $this->requestSettlement()->assertCreated()->assertJsonPath('data.net_amount', 880);
        $this->assertDatabaseCount('settlement_items', 2);
    }
}
