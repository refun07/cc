<?php

namespace Tests\Feature;

use App\Models\{CommunityCentre, CentreFloor, User};
use App\Services\BookingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdditiveHallChargesTest extends TestCase
{
    use RefreshDatabase;

    public function test_floor_utilities_add_to_full_hall_rent_and_vat_only_taxes_hall(): void
    {
        $centre=CommunityCentre::create(['name'=>'Charges QA','slug'=>'charges-qa','area'=>'QA','capacity'=>200,'base_price'=>15000,'half_day_price'=>15000,'full_day_price'=>30000,'status'=>'active']);
        $items=array_map(fn($cost,$label)=>['label'=>$label,'amounts'=>['half_day_morning'=>$cost,'half_day_evening'=>$cost,'full_day'=>$cost*2]],[4000,1000,3000,8000,1000],['Electricity','Water','Gas','AC','Cleaning']);
        foreach (['First floor','Second floor'] as $name) {
            $floor=CentreFloor::create(['centre_id'=>$centre->id,'name'=>$name,'capacity'=>200,'half_day_price'=>15000,'full_day_price'=>30000,'bill_items'=>$items,'status'=>'active']);
            foreach (['half_day_morning'=>34250,'half_day_evening'=>34250,'full_day'=>68500] as $session=>$expected) {
                $quote=app(BookingService::class)->quote($centre,$session,10,[],0,[],$floor);
                $this->assertEquals($expected,$quote['total_amount']);
                $this->assertEquals($session==='full_day'?4500:2250,$quote['vat_amount']);
                $this->assertEquals($session==='full_day'?30000:15000,$quote['bill_breakdown'][0]['lines'][0]['amount']);
                $this->assertCount(7,$quote['bill_breakdown'][0]['lines']);
                $this->assertEquals($expected,array_sum(array_column($quote['bill_breakdown'][0]['lines'],'amount')));
            }
        }
    }

    public function test_mixed_dates_round_to_poisha_and_saved_booking_does_not_reprice(): void
    {
        $centre=CommunityCentre::create(['name'=>'Decimal QA','slug'=>'decimal-qa','area'=>'QA','capacity'=>100,'base_price'=>100.01,'half_day_price'=>100.01,'full_day_price'=>200.03,'commission_rate'=>2.5,'bill_items'=>[['label'=>'Water','amounts'=>['half_day_morning'=>0.1,'full_day'=>0.2]]],'status'=>'active']);
        $dates=[['date'=>now()->addDays(20)->toDateString(),'session_type'=>'half_day_morning'],['date'=>now()->addDays(21)->toDateString(),'session_type'=>'full_day']];
        $service=app(BookingService::class);$quote=$service->quote($centre,'full_day',10,[],0,$dates);
        $this->assertEquals(0.3,$quote['additional_charges']);$this->assertEquals(45.01,$quote['vat_amount']);
        $sum=collect($quote['bill_breakdown'])->sum(fn($day)=>collect($day['lines'])->sum('amount'));
        $this->assertEqualsWithDelta($quote['total_amount'],$sum,0.001);
        $customer=User::factory()->create(['role'=>'customer']);
        $booking=$service->create($centre,['user_id'=>$customer->id,'customer_name'=>'QA','customer_phone'=>'01900000000','event_date'=>$dates[0]['date'],'session_type'=>'half_day_morning','booking_dates'=>$dates,'guest_count'=>10]);
        $before=$booking->fresh()->getAttributes();$centre->update(['bill_items'=>[],'half_day_price'=>9999]);
        $this->assertSame($before,$booking->fresh()->getAttributes());
        $this->assertEquals($quote['total_amount'],$booking->total_amount);
    }

    public function test_inherited_floor_costs_match_centre_and_explicit_empty_override_is_respected(): void
    {
        $centre=CommunityCentre::create(['name'=>'Inheritance QA','slug'=>'inheritance-qa','area'=>'QA','capacity'=>100,'base_price'=>15000,'half_day_price'=>15000,'full_day_price'=>30000,'bill_items'=>[['label'=>'Electricity','amounts'=>['half_day_morning'=>3000]]],'status'=>'active']);
        $floor=CentreFloor::create(['centre_id'=>$centre->id,'name'=>'Inherited','bill_items'=>null,'status'=>'active']);
        $service=app(BookingService::class);
        $quote=$service->quote($centre,'half_day_morning',10,[],0,[],$floor);
        $this->assertEquals(20250,$quote['total_amount']);$this->assertEquals(3000,$quote['additional_charges']);
        $floor->update(['bill_items'=>[]]);
        $this->assertEquals(17250,$service->quote($centre,'half_day_morning',10,[],0,[],$floor->fresh())['total_amount']);
    }
}
