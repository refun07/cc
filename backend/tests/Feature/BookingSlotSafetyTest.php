<?php

namespace Tests\Feature;

use App\Models\{AvailabilitySlot, Booking, CentreFloor, CommunityCentre};
use App\Services\BookingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class BookingSlotSafetyTest extends TestCase
{
    use RefreshDatabase;

    private function centre(): CommunityCentre
    {
        return CommunityCentre::create(['name' => 'Slot safety QA', 'slug' => Str::random(12), 'area' => 'QA', 'capacity' => 100, 'base_price' => 500, 'half_day_price' => 500, 'full_day_price' => 1000, 'status' => 'active']);
    }

    private function legacy(CommunityCentre $centre, string $session, ?int $floorId = null): Booking
    {
        return Booking::create(['booking_no' => 'QA-'.Str::random(12), 'centre_id' => $centre->id, 'centre_floor_id' => $floorId, 'customer_name' => 'Synthetic QA', 'customer_phone' => '01900000000', 'event_date' => '2027-06-01', 'session_type' => $session, 'status' => 'payment_pending']);
    }

    public function test_legacy_booking_without_date_or_availability_rows_still_blocks_its_session(): void
    {
        $centre = $this->centre();$this->legacy($centre, 'half_day_morning');
        $service = app(BookingService::class);
        $this->assertFalse($service->isAvailable($centre->id, '2027-06-01', 'half_day_morning'));
        $this->assertFalse($service->isAvailable($centre->id, '2027-06-01', 'full_day'));
        $this->assertTrue($service->isAvailable($centre->id, '2027-06-01', 'half_day_evening'));
        $this->getJson('/api/centres/'.$centre->slug.'/calendar?from=2027-06-01&to=2027-06-01')->assertOk()->assertJsonPath('data.0.half_day_morning', false)->assertJsonPath('data.0.full_day', false)->assertJsonPath('data.0.half_day_evening', true);
        try {
            $service->create($centre, ['customer_name' => 'Second QA', 'customer_phone' => '01900000001', 'guest_count' => 10, 'event_date' => '2027-06-01', 'session_type' => 'half_day_morning']);
            $this->fail('A conflicting booking must not be created.');
        } catch (\Illuminate\Validation\ValidationException $error) {
            $this->assertArrayHasKey('event_date', $error->errors());
        }
        $this->assertDatabaseCount('bookings', 1);
        $this->assertDatabaseCount('availability_slots', 0);
    }

    public function test_whole_venue_booking_blocks_new_floors_and_floor_booking_blocks_whole_venue(): void
    {
        $centre = $this->centre();$floor = CentreFloor::create(['centre_id' => $centre->id, 'name' => 'One', 'status' => 'active']);
        $booking = $this->legacy($centre, 'full_day');
        $booking->bookingDates()->create(['date' => '2027-06-01', 'session_type' => 'full_day']);
        $this->assertFalse(app(BookingService::class)->isAvailable($centre->id, '2027-06-01', 'half_day_evening', false, $floor->id));
        $this->getJson('/api/centres/'.$centre->slug.'/calendar?floor_id='.$floor->id.'&from=2027-06-01&to=2027-06-01')->assertOk()->assertJsonPath('data.0.any', false);
        $booking->update(['centre_floor_id' => $floor->id]);
        $this->assertFalse(app(BookingService::class)->isAvailable($centre->id, '2027-06-01', 'full_day'));
    }

    public function test_global_block_cannot_be_overridden_by_a_floor_available_row(): void
    {
        $centre = $this->centre();$floor = CentreFloor::create(['centre_id' => $centre->id, 'name' => 'One', 'status' => 'active']);
        AvailabilitySlot::create(['centre_id' => $centre->id, 'date' => '2027-06-01', 'session_type' => 'full_day', 'status' => 'blocked']);
        AvailabilitySlot::create(['centre_id' => $centre->id, 'centre_floor_id' => $floor->id, 'date' => '2027-06-01', 'session_type' => 'full_day', 'status' => 'available']);
        $this->assertFalse(app(BookingService::class)->isAvailable($centre->id, '2027-06-01', 'half_day_morning', false, $floor->id));
        $this->getJson('/api/centres/'.$centre->slug.'/calendar?floor_id='.$floor->id.'&from=2027-06-01&to=2027-06-01')->assertOk()->assertJsonPath('data.0.any', false);
    }

    public function test_cancelled_and_refunded_legacy_bookings_do_not_block_new_requests(): void
    {
        $centre = $this->centre();$booking = $this->legacy($centre, 'full_day');
        foreach (['cancelled', 'refunded'] as $status) {
            $booking->update(['status' => $status]);
            $this->assertTrue(app(BookingService::class)->isAvailable($centre->id, '2027-06-01', 'full_day'));
            $this->getJson('/api/centres/'.$centre->slug.'/calendar?from=2027-06-01&to=2027-06-01')->assertOk()->assertJsonCount(0, 'data');
        }
    }
}
