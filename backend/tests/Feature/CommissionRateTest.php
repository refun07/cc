<?php

namespace Tests\Feature;

use App\Models\{CommunityCentre, User};
use App\Services\BookingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class CommissionRateTest extends TestCase
{
    use RefreshDatabase;

    private function centre(): CommunityCentre
    {
        return CommunityCentre::create(['name'=>'Commission QA','slug'=>Str::random(12),'area'=>'QA','capacity'=>100,'base_price'=>1000,'half_day_price'=>1000,'full_day_price'=>2000,'status'=>'active']);
    }

    public function test_new_centres_and_quotes_default_to_zero_commission_with_fifteen_percent_vat(): void
    {
        $centre = $this->centre();
        $this->assertEquals(0, $centre->fresh()->commission_rate);
        $quote = app(BookingService::class)->quote($centre, 'half_day_morning', 10, []);
        $this->assertEquals(0, $quote['service_charge']);
        $this->assertEquals(150, $quote['vat_amount']);
        $this->assertEquals(1150, $quote['total_amount']);
        $id = DB::table('community_centres')->insertGetId(['name'=>'Raw default QA','slug'=>Str::random(12),'area'=>'QA','base_price'=>1000,'half_day_price'=>1000,'full_day_price'=>2000]);
        $this->assertEquals(0, DB::table('community_centres')->where('id',$id)->value('commission_rate'));
        $admin=User::factory()->create(['role'=>'admin','api_token'=>Str::random(72)]);
        foreach ([[],['commission_rate'=>null]] as $extra) {
            $this->withToken($admin->api_token)->postJson('/api/admin/centres',array_merge(['name'=>'API default QA','area'=>'QA','capacity'=>100,'morning_price'=>1000,'evening_price'=>1000,'full_day_price'=>2000,'status'=>'active'],$extra))->assertCreated();
        }
        $this->assertEquals(0,CommunityCentre::where('name','API default QA')->sum('commission_rate'));
    }

    public function test_admin_can_change_future_rate_without_repricing_existing_booking(): void
    {
        $centre=$this->centre();$customer=User::factory()->create(['role'=>'customer']);
        $service=app(BookingService::class);
        $booking=$service->create($centre,['user_id'=>$customer->id,'customer_name'=>$customer->name,'customer_phone'=>'01900000000','event_date'=>now()->addDays(20)->toDateString(),'session_type'=>'half_day_morning','guest_count'=>10]);
        $before=$booking->fresh()->getAttributes();
        $admin=User::factory()->create(['role'=>'admin','api_token'=>Str::random(72)]);
        $this->withToken($admin->api_token)->patchJson('/api/admin/centres/'.$centre->id.'/commission',['commission_rate'=>2.5])->assertOk()->assertJsonPath('commission_rate',2.5);
        $quote=$service->quote($centre->fresh(),'half_day_morning',10,[]);
        $this->assertEquals(25,$quote['service_charge']);$this->assertEquals(150,$quote['vat_amount']);
        $this->assertSame($before,$booking->fresh()->getAttributes());
        $this->withToken($admin->api_token)->patchJson('/api/admin/centres/'.$centre->id.'/commission',['commission_rate'=>0])->assertOk();
        $this->assertEquals(0,$service->quote($centre->fresh(),'half_day_morning',10,[])['service_charge']);
        foreach ([-1,25.01,null] as $rate) $this->withToken($admin->api_token)->patchJson('/api/admin/centres/'.$centre->id.'/commission',['commission_rate'=>$rate])->assertUnprocessable();
        $this->assertSame($before,$booking->fresh()->getAttributes());
    }

    public function test_customer_and_owner_cannot_change_commission(): void
    {
        $centre=$this->centre();
        foreach (['customer','owner','caretaker','area_admin'] as $role) {
            $user=User::factory()->create(['role'=>$role,'api_token'=>Str::random(72)]);
            $this->withToken($user->api_token)->patchJson('/api/admin/centres/'.$centre->id.'/commission',['commission_rate'=>10])->assertForbidden();
        }
        $this->assertEquals(0,$centre->fresh()->commission_rate);
    }
}
