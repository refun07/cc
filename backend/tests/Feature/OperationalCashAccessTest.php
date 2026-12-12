<?php

namespace Tests\Feature;

use App\Models\{Booking, CommunityCentre, User};
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class OperationalCashAccessTest extends TestCase
{
    use RefreshDatabase;

    private function actor(string $role, array $extra = []): User
    {
        return User::factory()->create(['role' => $role, 'api_token' => Str::random(72)] + $extra);
    }

    private function centre(string $zone = '5'): CommunityCentre
    {
        return CommunityCentre::create(['name' => 'Cash Scope QA', 'slug' => Str::random(12), 'area' => 'QA', 'working_area' => $zone, 'capacity' => 100, 'full_day_price' => 1000, 'status' => 'active']);
    }

    private function booking(CommunityCentre $centre): Booking
    {
        return Booking::create(['booking_no' => 'CASH-'.Str::random(10), 'centre_id' => $centre->id, 'customer_name' => 'Synthetic', 'customer_phone' => '01900000000', 'event_date' => today()->addMonth(), 'session_type' => 'full_day', 'total_amount' => 1000, 'paid_amount' => 0, 'due_amount' => 1000, 'status' => 'payment_pending']);
    }

    private function collect(User $actor, Booking $booking, ?string $key = null)
    {
        return $this->withToken($actor->api_token)->postJson('/api/operations/payments/cash', ['booking_no' => $booking->booking_no, 'request_key' => $key ?? (string) Str::uuid(), 'custom_payment_amount' => 1, 'payment_method' => 'ekPay']);
    }

    public function test_only_operational_roles_can_record_cash_and_full_amount_is_server_controlled(): void
    {
        $booking = $this->booking($this->centre());
        foreach (['customer', 'owner', 'staff', 'waste_partner', 'project_coordinator'] as $role) $this->collect($this->actor($role), $booking)->assertForbidden();
        $this->assertDatabaseCount('payment_receipts', 0);
        $admin = $this->actor('admin');$key = (string) Str::uuid();
        $this->collect($admin, $booking, $key)->assertOk()->assertJsonPath('data.status', 'confirmed')->assertJsonPath('data.due_amount', 0);
        $this->collect($admin, $booking, $key)->assertOk();
        $this->assertDatabaseCount('payment_receipts', 1);
        $this->assertDatabaseHas('payment_receipts', ['booking_id' => $booking->id, 'payment_method' => 'Cash', 'amount' => 1000]);
    }

    public function test_zone_admin_and_caretaker_cannot_collect_outside_assigned_scope(): void
    {
        $centre = $this->centre();$foreign = $this->booking($this->centre('6'));
        $zone = $this->actor('area_admin', ['area_scope' => '5']);
        $caretaker = $this->actor('caretaker', ['caretaker_centre_id' => $centre->id, 'coordinator_permissions' => ['bookings.create', 'bookings.view']]);
        $this->collect($zone, $foreign)->assertForbidden();
        $this->collect($caretaker, $foreign)->assertForbidden();
        $this->collect($this->actor('area_admin'), $this->booking($centre))->assertForbidden();
        $this->collect($this->actor('caretaker', ['caretaker_centre_id' => $centre->id]), $this->booking($centre))->assertForbidden();
        $this->collect($zone, $this->booking($centre))->assertOk();
        $this->collect($caretaker, $this->booking($centre))->assertOk();
        $this->assertDatabaseCount('payment_receipts', 2);
    }

    public function test_zone_and_caretaker_can_create_scoped_cash_bookings_and_collisions_are_rejected(): void
    {
        foreach (['area_admin', 'caretaker'] as $role) {
            $centre = $this->centre();
            $actor = $this->actor($role, ['area_scope' => '5', 'caretaker_centre_id' => $centre->id, 'coordinator_permissions' => ['bookings.create']]);
            $url = $role === 'area_admin' ? '/api/area/bookings' : '/api/coordinator/bookings';
            $payload = ['centre_slug' => $centre->slug, 'customer_name' => 'Synthetic', 'customer_phone' => '01900000000', 'event_date' => today()->addMonth()->toDateString(), 'session_type' => 'full_day', 'guest_count' => 10, 'mark_paid' => true, 'payment_method' => 'Cash', 'payment_option' => 'full'];
            $this->withToken($actor->api_token)->postJson($url, $payload)->assertCreated()->assertJsonPath('data.status', 'confirmed')->assertJsonPath('data.due_amount', 0);
            $this->postJson($url, $payload)->assertUnprocessable()->assertJsonValidationErrors('event_date');
            $foreign = $this->centre('6');
            $this->postJson($url, array_merge($payload, ['centre_slug' => $foreign->slug]))->assertForbidden();
        }
        $this->assertDatabaseCount('bookings', 2);
        $this->assertDatabaseCount('payment_receipts', 2);
    }

    public function test_owner_cannot_use_owner_booking_or_offline_endpoint_to_record_cash(): void
    {
        $owner = $this->actor('owner');$centre = $this->centre();$centre->update(['owner_id' => $owner->id]);
        $booking = $this->booking($centre);
        $this->withToken($owner->api_token)->postJson('/api/owner/payments/offline', ['booking_no' => $booking->booking_no, 'payment_method' => 'Cash', 'request_key' => (string) Str::uuid()])->assertForbidden();
        $this->postJson('/api/owner/bookings', ['customer_name' => 'Synthetic', 'customer_phone' => '01900000000', 'event_date' => today()->addMonth()->toDateString(), 'session_type' => 'full_day', 'guest_count' => 10, 'mark_paid' => true, 'payment_method' => 'Cash'])->assertForbidden();
        $this->assertDatabaseCount('payments', 0);
    }
}
