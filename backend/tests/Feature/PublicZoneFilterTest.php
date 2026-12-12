<?php

namespace Tests\Feature;

use App\Models\CommunityCentre;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicZoneFilterTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_area_search_never_uses_internal_working_area(): void
    {
        foreach ([['ওয়ার্ড-৩৫', '৫'], ['Basabo', 'zone-5'], ['Ward 5', '2'], ['Basabo', 'internal-secret'], ['Hidden', '3']] as $index => [$area, $zone]) {
            CommunityCentre::create(['name' => 'Centre '.$index, 'slug' => 'area-test-'.$index, 'area' => $area, 'working_area' => $zone, 'status' => $index === 4 ? 'suspended' : 'active']);
        }
        $this->getJson('/api/centres?'.http_build_query(['area' => 'ওয়ার্ড-৩৫']))->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.area', 'ওয়ার্ড-৩৫');
        $this->getJson('/api/centres?area=Basabo')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/centres?area=5')->assertOk()->assertJsonMissing(['area' => 'Basabo']);
        $this->getJson('/api/centres?area=Ward%205')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.area', 'Ward 5');
        $this->getJson('/api/centres?area=zone-5')->assertOk()->assertJsonCount(0, 'data');
        $areas = $this->getJson('/api/centre-areas')->assertOk()->assertHeader('Cache-Control', 'no-store, private')->json('data');
        $this->assertEqualsCanonicalizing(['Basabo', 'Ward 5', 'ওয়ার্ড-৩৫'], $areas);
        $this->assertDatabaseHas('community_centres', ['slug' => 'area-test-1', 'working_area' => 'zone-5']);
    }

    public function test_empty_database_has_no_demo_areas(): void
    {
        $this->getJson('/api/centre-areas')->assertOk()->assertExactJson(['data' => []]);
    }
}
