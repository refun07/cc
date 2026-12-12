<?php

namespace Tests\Feature;

use App\Models\CentreFloor;
use App\Models\CommunityCentre;
use App\Models\User;
use App\Services\BookingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class SessionPricingTest extends TestCase
{
    use RefreshDatabase;

    private function fixture(): array
    {
        $owner = User::factory()->create(['role' => 'owner', 'api_token' => Str::random(72)]);
        $centre = CommunityCentre::create(['owner_id' => $owner->id, 'name' => 'Session Centre', 'slug' => Str::random(12), 'area' => 'Dhaka', 'capacity' => 500, 'base_price' => 10000, 'half_day_price' => 10000, 'full_day_price' => 30000, 'status' => 'active']);
        return [$owner, $centre];
    }

    public function test_legacy_prices_and_floor_overrides_continue_to_work(): void
    {
        [, $centre] = $this->fixture();
        $floor = CentreFloor::create(['centre_id' => $centre->id, 'name' => 'First floor', 'half_day_price' => 8000]);
        $service = app(BookingService::class);
        foreach (['half_day_morning', 'half_day_evening'] as $session) {
            $this->assertSame(10000.0, $service->quote($centre, $session, 100, [])['venue_amount']);
            $this->assertSame(8000.0, $service->quote($centre, $session, 100, [], 0, [], $floor)['venue_amount']);
        }
        $centre->update(['morning_price' => 11000, 'evening_price' => 12000]);
        $this->assertSame(8000.0, $centre->sessionPrice('half_day_evening', $floor));
        $floor->update(['half_day_price' => 0, 'morning_price' => 0]);
        $this->assertSame(0.0, $centre->sessionPrice('half_day_morning', $floor));
        $this->assertSame(12000.0, $centre->sessionPrice('half_day_evening', $floor));
    }

    public function test_owner_saves_separate_rates_and_multidate_quotes_use_each_session(): void
    {
        [$owner, $centre] = $this->fixture();
        $this->withToken($owner->api_token)->patchJson('/api/owner/profile', ['morning_price' => 29750.50, 'evening_price' => 30250.75])->assertOk();
        $centre->refresh();
        $service = app(BookingService::class);
        $this->assertSame(29750.50, $service->quote($centre, 'half_day_morning', 100, [])['venue_amount']);
        $this->assertSame(30250.75, $service->quote($centre, 'half_day_evening', 100, [])['venue_amount']);
        $this->assertSame(90001.25, $service->quote($centre, 'full_day', 100, [], 0, [
            ['session_type' => 'half_day_morning'], ['session_type' => 'half_day_evening'], ['session_type' => 'full_day'],
        ])['venue_amount']);
        $this->getJson('/api/centres/'.$centre->slug)->assertOk()->assertJsonPath('data.morning_price', 29750.5)->assertJsonPath('data.evening_price', 30250.75);
        $this->withToken($owner->api_token)->patchJson('/api/owner/profile', ['morning_price' => -1])->assertUnprocessable();
    }

    public function test_floor_rates_are_saved_exposed_and_used_for_booking(): void
    {
        [$owner, $centre] = $this->fixture();
        $id = $this->withToken($owner->api_token)->postJson('/api/owner/floors', ['name' => 'Second floor', 'morning_price' => 19500, 'evening_price' => 20000, 'status' => 'active'])->assertCreated()->json('data.id');
        $floor = CentreFloor::findOrFail($id);
        $service = app(BookingService::class);
        $this->assertSame(19500.0, $service->quote($centre, 'half_day_morning', 100, [], 0, [], $floor)['venue_amount']);
        $this->assertSame(20000.0, $service->quote($centre, 'half_day_evening', 100, [], 0, [], $floor)['venue_amount']);
        $this->getJson('/api/centres/'.$centre->slug)->assertOk()->assertJsonPath('data.floors.0.morning_price', 19500)->assertJsonPath('data.floors.0.evening_price', 20000);
        $other = User::factory()->create(['role' => 'owner', 'api_token' => Str::random(72)]);
        $this->withToken($other->api_token)->patchJson('/api/owner/floors/'.$id, ['name' => 'Second floor', 'evening_price' => 1])->assertForbidden();
    }

    public function test_admin_can_create_a_centre_with_both_session_rates_and_list_filters_use_them(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'api_token' => Str::random(72)]);
        $payload = ['name' => 'New Centre', 'area' => 'Dhaka', 'capacity' => 100, 'morning_price' => 600, 'evening_price' => 400, 'full_day_price' => 900, 'status' => 'active'];
        $this->withToken($admin->api_token)->postJson('/api/admin/centres', $payload)->assertCreated();
        $this->getJson('/api/centres?max_price=450&sort=price_low')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.starting_price', 400);
        $this->getJson('/api/centres?max_price=350')->assertOk()->assertJsonCount(0, 'data');
        unset($payload['evening_price']);
        $this->withToken($admin->api_token)->postJson('/api/admin/centres', $payload)->assertUnprocessable();
    }
}
