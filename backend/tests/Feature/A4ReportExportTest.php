<?php

namespace Tests\Feature;

use App\Models\CommunityCentre;
use App\Models\InventoryStockCount;
use App\Models\Settlement;
use App\Models\User;
use App\Models\WasteStream;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class A4ReportExportTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_exports_include_all_records_and_keep_centre_scope(): void
    {
        $owner = User::factory()->create(['role' => 'owner', 'api_token' => Str::random(72)]);
        $other = User::factory()->create(['role' => 'owner', 'api_token' => Str::random(72)]);
        $centre = CommunityCentre::create(['owner_id' => $owner->id, 'name' => 'A4 QA', 'slug' => 'a4-qa', 'area' => 'Wari', 'capacity' => 100, 'base_price' => 100, 'status' => 'active']);
        for ($i = 1; $i <= 26; $i++) {
            Settlement::create(['centre_id' => $centre->id, 'settlement_no' => 'A4-'.$i, 'period_start' => '2026-10-01', 'period_end' => '2026-10-15', 'status' => 'pending', 'net_amount' => 10]);
        }
        for ($i = 1; $i <= 52; $i++) {
            InventoryStockCount::create(['centre_id' => $centre->id, 'count_no' => 'A4-'.$i, 'count_date' => '2026-10-15', 'status' => 'draft']);
        }
        $before = Settlement::all()->toJson().InventoryStockCount::all()->toJson();
        $this->withToken($owner->api_token)->getJson('/api/owner/accounting')->assertOk()->assertJsonCount(24, 'settlements');
        $this->withToken($owner->api_token)->getJson('/api/owner/accounting?format=print')->assertOk()->assertJsonCount(26, 'settlements');
        $this->withToken($owner->api_token)->getJson('/api/owner/inventory-system')->assertOk()->assertJsonCount(50, 'stock_counts');
        $this->withToken($owner->api_token)->getJson('/api/owner/inventory-system?format=print')->assertOk()->assertJsonCount(52, 'stock_counts');
        $this->withToken($other->api_token)->getJson('/api/owner/accounting?format=print')->assertOk()->assertJsonCount(0, 'settlements');
        $this->withToken($other->api_token)->getJson('/api/owner/inventory-system?format=print')->assertOk()->assertJsonCount(0, 'stock_counts');
        $this->assertSame($before, Settlement::all()->toJson().InventoryStockCount::all()->toJson());
    }

    public function test_impact_print_includes_more_than_100_pickups_without_other_partners_data(): void
    {
        $partner = User::factory()->create(['role' => 'waste_partner', 'api_token' => Str::random(72)]);
        $other = User::factory()->create(['role' => 'waste_partner', 'api_token' => Str::random(72)]);
        $centre = CommunityCentre::create(['name' => 'Waste QA', 'slug' => 'waste-qa', 'area' => 'Wari', 'capacity' => 100, 'base_price' => 100, 'status' => 'active']);
        for ($i = 1; $i <= 102; $i++) {
            WasteStream::create(['centre_id' => $centre->id, 'assigned_partner_id' => $partner->id, 'waste_type' => 'Paper', 'quantity' => 2, 'unit' => 'kg', 'status' => 'recycled']);
        }
        WasteStream::create(['centre_id' => $centre->id, 'assigned_partner_id' => $other->id, 'waste_type' => 'Plastic', 'quantity' => 2, 'unit' => 'kg', 'status' => 'recycled']);
        $before = WasteStream::all()->toJson();
        $this->withToken($partner->api_token)->getJson('/api/partner/pickups?scope=completed')->assertOk()->assertJsonCount(100, 'data');
        $this->withToken($partner->api_token)->getJson('/api/partner/pickups?scope=completed&format=print')->assertOk()->assertJsonCount(102, 'data');
        $this->withToken($other->api_token)->getJson('/api/partner/pickups?scope=completed&format=print')->assertOk()->assertJsonCount(1, 'data');
        $this->assertSame($before, WasteStream::all()->toJson());
    }
}
