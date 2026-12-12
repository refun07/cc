<?php

namespace Tests\Feature;

use App\Models\CentreFloor;
use App\Models\CommunityCentre;
use App\Models\User;
use App\Services\BookingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class SpecialDayPricingTest extends TestCase
{
    use RefreshDatabase;

    private function fixture(): array
    {
        $owner = User::factory()->create(['role' => 'owner', 'api_token' => Str::random(72)]);
        $centre = CommunityCentre::create(['owner_id' => $owner->id, 'name' => 'Special prices QA', 'slug' => Str::random(12), 'area' => 'Dhaka', 'capacity' => 500, 'base_price' => 10000, 'half_day_price' => 10000, 'morning_price' => 11000, 'evening_price' => 12000, 'full_day_price' => 30000, 'status' => 'active']);
        return [$owner, $centre];
    }

    public function test_owner_can_save_clear_and_reload_optional_prices(): void
    {
        [$owner, $centre] = $this->fixture();
        $prices = ['friday' => ['half_day_morning' => 15000.50, 'half_day_evening' => null], 'saturday' => ['full_day' => 40000]];
        $this->withToken($owner->api_token)->patchJson('/api/owner/profile', ['special_prices' => $prices])->assertOk();
        $this->getJson('/api/centres/'.$centre->slug)->assertOk()->assertJsonPath('data.special_prices.friday.half_day_morning', 15000.5);
        $centre->refresh();
        $this->assertSame(15000.50, $centre->sessionPrice('half_day_morning', null, '2026-11-13'));
        $this->assertSame(12000.0, $centre->sessionPrice('half_day_evening', null, '2026-11-13'));
        $this->assertSame(40000.0, $centre->sessionPrice('full_day', null, '2026-11-14'));
        $this->assertSame(11000.0, $centre->sessionPrice('half_day_morning', null, '2026-11-15'));
        $this->withToken($owner->api_token)->patchJson('/api/owner/profile', ['name' => 'Unrelated edit'])->assertOk();
        $this->assertEquals($prices, $centre->fresh()->special_prices);
        $this->withToken($owner->api_token)->patchJson('/api/owner/profile', ['special_prices' => ['friday' => ['half_day_morning' => null]]])->assertOk();
        $this->assertSame(11000.0, $centre->fresh()->sessionPrice('half_day_morning', null, '2026-11-13'));
    }

    public function test_multidate_quote_and_saved_booking_use_each_date_and_keep_old_totals(): void
    {
        $this->travelTo(\Carbon\Carbon::parse('2026-11-09 12:00:00'));
        [, $centre] = $this->fixture();
        $centre->update(['special_prices' => ['friday' => ['half_day_morning' => 15000], 'saturday' => ['half_day_evening' => 18000]]]);
        $dates = [['date' => '2026-11-13', 'session_type' => 'half_day_morning'], ['date' => '2026-11-14', 'session_type' => 'half_day_evening'], ['date' => '2026-11-15', 'session_type' => 'full_day']];
        $this->postJson('/api/bookings/quote', ['centre_slug' => $centre->slug, 'session_type' => 'full_day', 'guest_count' => 50, 'booking_dates' => $dates])->assertOk()->assertJsonPath('data.venue_amount', 63000);
        $service = app(BookingService::class);
        $booking = $service->create($centre, ['customer_name' => 'Synthetic QA', 'customer_phone' => '01700000000', 'guest_count' => 50, 'event_type' => 'Other', 'booking_dates' => $dates]);
        $this->assertEquals(63000, $booking->venue_amount);
        $before = $booking->fresh()->getAttributes();
        $centre->update(['special_prices' => null]);
        $this->assertSame($before, $booking->fresh()->getAttributes());
        $this->assertSame(53000.0, $service->quote($centre, 'full_day', 50, [], 0, $dates)['venue_amount']);
    }

    public function test_floor_special_rates_blank_fallback_zero_and_scope(): void
    {
        [$owner, $centre] = $this->fixture();
        $centre->update(['special_prices' => ['friday' => ['half_day_morning' => 99000]]]);
        $id = $this->withToken($owner->api_token)->postJson('/api/owner/floors', ['name' => 'QA floor', 'morning_price' => 8000, 'special_prices' => ['friday' => ['half_day_morning' => null], 'saturday' => ['half_day_morning' => 0]], 'status' => 'active'])->assertCreated()->json('data.id');
        $floor = CentreFloor::findOrFail($id);
        $this->assertSame(8000.0, $centre->sessionPrice('half_day_morning', $floor, '2026-11-13'));
        $this->assertSame(0.0, $centre->sessionPrice('half_day_morning', $floor, '2026-11-14'));
        $other = User::factory()->create(['role' => 'owner', 'api_token' => Str::random(72)]);
        $this->withToken($other->api_token)->patchJson('/api/owner/floors/'.$id, ['name' => 'QA floor', 'special_prices' => null])->assertForbidden();
        $this->getJson('/api/centres/'.$centre->slug)->assertOk()->assertJsonPath('data.floors.0.special_prices.saturday.half_day_morning', 0);
    }

    public function test_rejects_invalid_prices_days_sessions_and_customer_edits(): void
    {
        [$owner] = $this->fixture();
        foreach ([['friday' => ['full_day' => -1]], ['friday' => ['full_day' => 1.234]], ['sunday' => ['full_day' => 1]], ['friday' => ['other' => 1]], ['friday' => ['full_day' => 'invalid']]] as $prices) {
            $this->withToken($owner->api_token)->patchJson('/api/owner/profile', ['special_prices' => $prices])->assertUnprocessable();
        }
        $customer = User::factory()->create(['role' => 'customer', 'api_token' => Str::random(72)]);
        $this->withToken($customer->api_token)->patchJson('/api/owner/profile', ['special_prices' => null])->assertForbidden();
    }

    public function test_admin_saves_all_six_rates_and_each_session_resolves_independently(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'api_token' => Str::random(72)]);
        $prices = ['friday' => ['half_day_morning' => 110, 'half_day_evening' => 120, 'full_day' => 230], 'saturday' => ['half_day_morning' => 130, 'half_day_evening' => 140, 'full_day' => 270]];
        $id = $this->withToken($admin->api_token)->postJson('/api/admin/centres', ['name' => 'Six prices QA', 'area' => 'Dhaka', 'capacity' => 50, 'morning_price' => 100, 'evening_price' => 100, 'full_day_price' => 200, 'status' => 'active', 'special_prices' => $prices])->assertCreated()->json('data.id');
        $centre = CommunityCentre::findOrFail($id);
        foreach (['friday' => '2026-11-13', 'saturday' => '2026-11-14'] as $day => $date) {
            foreach ($prices[$day] as $session => $rate) {
                $this->assertSame((float) $rate, $centre->sessionPrice($session, null, $date));
            }
        }
    }
}
