<?php

namespace Tests\Feature;

use App\Models\AppSetting;
use App\Models\Booking;
use App\Models\CommunityCentre;
use App\Models\WasteStream;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HomepageStatsTest extends TestCase
{
    use RefreshDatabase;

    public function test_empty_database_has_real_zero_totals_instead_of_demo_numbers(): void
    {
        $stats = $this->getJson('/api/homepage')->assertOk()->assertHeader('Cache-Control', 'no-store, private')->json('data.stats');
        $this->assertSame([0, 0, 0, 0], array_column($stats, 'value'));
        $this->assertSame(['centres', 'events', 'areas', 'waste'], array_column($stats, 'id'));
        $this->assertSame(['', '', '', ''], array_column($stats, 'suffix'));
    }

    public function test_public_totals_exclude_inactive_unverified_unfinished_and_non_weight_records(): void
    {
        $centre = $this->centre('first', 'Region 5');
        $this->centre('second', ' Region 5 ');
        $this->centre('third', 'Region 2');
        $this->centre('unverified', 'Region 8', ['is_verified' => false]);
        $this->centre('suspended', 'Region 9', ['status' => 'suspended']);
        foreach (['completed', 'completed', 'confirmed', 'cancelled', 'payment_pending', 'refunded'] as $index => $status) {
            Booking::create([
                'booking_no' => 'QA-STATS-'.$index, 'centre_id' => $centre->id,
                'customer_name' => 'Synthetic QA', 'customer_phone' => '01800000000',
                'event_date' => '2026-01-01', 'session_type' => 'full_day', 'status' => $status,
            ]);
        }
        foreach ([['recycled', 'kg', 1250.25], ['recycled', 'kg', 0.5], ['recycled', 'pcs', 900],
            ['collected', 'kg', 600], ['pickup_assigned', 'kg', 200], ['composted', 'kg', 300],
            ['disposed_safely', 'kg', 700]] as [$status, $unit, $quantity]) {
            WasteStream::create(['centre_id' => $centre->id, 'waste_type' => 'Synthetic material',
                'status' => $status, 'unit' => $unit, 'quantity' => $quantity]);
        }

        $stats = $this->getJson('/api/homepage')->assertOk()->json('data.stats');
        $this->assertSame([3, 2, 2, 1250.75], array_column($stats, 'value'));
        $this->assertSame('Waste recycled (kg)', $stats[3]['label']);
        $this->assertSame('Areas served', $stats[2]['label']);
        $this->assertNotEmpty($stats[3]['label_bn']);

        $centre->update(['status' => 'suspended']);
        $this->getJson('/api/homepage')->assertJsonPath('data.stats.0.value', 2)
            ->assertJsonPath('data.stats.1.value', 2)->assertJsonPath('data.stats.3.value', 1250.75);
    }

    public function test_public_reads_override_cms_demo_totals_without_mutating_saved_content(): void
    {
        $saved = json_encode(['hero' => ['badge' => 'Keep this content'],
            'stats' => [['label' => 'Demo', 'value' => 9999]]]);
        AppSetting::put('homepage_content', $saved);
        $this->getJson('/api/homepage')->assertOk()->assertJsonPath('data.hero.badge', 'Keep this content')
            ->assertJsonPath('data.stats.0.value', 0);
        $this->assertSame($saved, AppSetting::get('homepage_content'));
    }

    private function centre(string $slug, string $region, array $overrides = []): CommunityCentre
    {
        return CommunityCentre::create($overrides + ['name' => 'QA '.$slug, 'slug' => $slug,
            'area' => $region, 'working_area' => 'Same internal region', 'status' => 'active', 'is_verified' => true]);
    }
}
