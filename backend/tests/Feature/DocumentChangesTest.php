<?php

namespace Tests\Feature;

use App\Models\{Booking, CommunityCentre, CentreDecorator, Payment, RefundApplication, User};
use App\Services\BookingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class DocumentChangesTest extends TestCase
{
    use RefreshDatabase;

    private function fixture(): array
    {
        $owner = User::factory()->create(['role'=>'owner','api_token'=>Str::random(72)]);
        $customer = User::factory()->create(['role'=>'customer','phone'=>'01900000001','api_token'=>Str::random(72)]);
        $centre = CommunityCentre::create(['name'=>'Document QA','slug'=>Str::random(12),'owner_id'=>$owner->id,'area'=>'QA','capacity'=>100,'base_price'=>1000,'half_day_price'=>1000,'morning_price'=>1000,'evening_price'=>2000,'full_day_price'=>3000,'status'=>'active']);
        return [$owner,$customer,$centre];
    }

    public function test_new_quotes_use_fifteen_percent_vat_without_repricing_history(): void
    {
        [$owner, $customer, $centre] = $this->fixture();
        $centre->update(['commission_rate' => 5]);
        $legacy = $this->paidBooking($centre, $customer);
        $legacy->update(['vat_amount' => 70, 'service_charge' => 50]);
        $before = $legacy->fresh()->getAttributes();
        $service = app(BookingService::class);
        foreach (['half_day_morning' => 1000, 'half_day_evening' => 2000, 'full_day' => 3000] as $session => $rate) {
            $quote = $service->quote($centre, $session, 10, []);
            $fee = round($rate * 0.05, 2);
            $vat = round($rate * 0.15, 2);
            $this->assertEquals($vat, $quote['vat_amount']);
            $this->assertEquals($rate + $fee + $vat, $quote['total_amount']);
            $this->assertEquals($quote['total_amount'], array_sum(array_column($quote['bill_breakdown'][0]['lines'], 'amount')));
        }
        // Utilities are separate charges, not subtracted from the hall rent.
        $this->withToken($owner->api_token)->patchJson('/api/owner/profile', [
            'bill_items' => [['label' => 'Electricity', 'amounts' => ['half_day_morning' => 1150]]],
        ])->assertOk();
        $this->assertSame($before, $legacy->fresh()->getAttributes());
        $this->withToken($customer->api_token)->getJson('/api/bookings/'.$legacy->booking_no)
            ->assertOk()->assertJsonPath('data.vat_amount', 70)->assertJsonPath('data.total_amount', 1000);
    }

    public function test_costs_are_added_to_hall_rent_and_snapshot_is_not_repriced(): void
    {
        [$owner,$customer,$centre]=$this->fixture();$service=app(BookingService::class);
        $original=$service->quote($centre,'half_day_morning',10,[]);
        $items=[['label'=>'Electricity','label_bn'=>'বিদ্যুৎ বিল','amounts'=>['half_day_morning'=>100,'half_day_evening'=>200,'full_day'=>300]]];
        $this->withToken($owner->api_token)->patchJson('/api/owner/profile',['bill_items'=>$items])->assertOk();
        $centre->refresh();$quote=$service->quote($centre,'half_day_morning',10,[]);
        foreach(['venue_amount','service_charge','vat_amount'] as $key)$this->assertSame($original[$key],$quote[$key]);
        $this->assertEquals($original['total_amount'] + 100, $quote['total_amount']);
        $this->assertEquals(1000, $quote['bill_breakdown'][0]['lines'][0]['amount']);
        $this->assertEquals(100, $quote['additional_charges']);
        $this->assertSame(100, $quote['bill_breakdown'][0]['lines'][1]['amount']);
        $this->assertEquals($quote['total_amount'],array_sum(array_column($quote['bill_breakdown'][0]['lines'],'amount')));
        $booking=$service->create($centre,['user_id'=>$customer->id,'customer_name'=>'QA','customer_phone'=>$customer->phone,'event_date'=>now()->addDays(30)->toDateString(),'session_type'=>'half_day_morning','guest_count'=>10]);
        $before=$booking->fresh()->getAttributes();
        $items[0]['label']='Changed after booking';$items[0]['amounts']['half_day_morning']=200;
        $this->withToken($owner->api_token)->patchJson('/api/owner/profile',['bill_items'=>$items])->assertOk();
        $this->assertSame($before,$booking->fresh()->getAttributes());
        $this->withToken($customer->api_token)->getJson('/api/bookings/'.$booking->booking_no)->assertOk()->assertJsonPath('data.bill_breakdown.0.lines.1.label','Electricity');
    }

    public function test_invalid_cost_allocation_is_rejected_before_profile_or_money_changes(): void
    {
        [$owner,,$centre]=$this->fixture();$before=$centre->fresh()->getAttributes();
        $this->withToken($owner->api_token)->patchJson('/api/owner/profile',['bill_items'=>[['label'=>'Too high','amounts'=>['half_day_morning'=>9999999999.99]]]])->assertUnprocessable();
        $this->assertSame($before,$centre->fresh()->getAttributes());
        $this->withToken($owner->api_token)->patchJson('/api/owner/profile',['bill_items'=>[['label'=>'Bad','amounts'=>['full_day'=>-1]]]])->assertUnprocessable();
        $this->assertDatabaseCount('payments',0);$this->assertDatabaseCount('bookings',0);
    }

    public function test_multidate_cents_reconcile_and_decorator_estimates_never_enter_total(): void
    {
        [$owner,,$centre]=$this->fixture();$service=app(BookingService::class);
        $dates=[['date'=>'2027-01-01','session_type'=>'half_day_morning'],['date'=>'2027-01-02','session_type'=>'half_day_evening']];
        $before=$service->quote($centre,'full_day',10,[],0,$dates);
        $this->withToken($owner->api_token)->postJson('/api/owner/decorators',['centre_id'=>$centre->id,'name'=>'QA decorator','phone'=>'01900000000','service_area'=>'QA','status'=>'active','estimate_items'=>[['label'=>'Chairs','amounts'=>['full_day'=>99999]]]])->assertCreated();
        $after=$service->quote($centre,'full_day',10,[],0,$dates);
        $this->assertSame($before,$after);
        $sum=collect($after['bill_breakdown'])->sum(fn($row)=>collect($row['lines'])->sum('amount'));
        $this->assertEquals($after['total_amount'],$sum);
        $this->getJson('/api/centres/'.$centre->slug)->assertOk()->assertJsonPath('data.decorators.0.estimate_items.0.amounts.full_day',99999);
    }

    private function paidBooking(CommunityCentre $centre, User $customer): Booking
    {
        $booking=Booking::create(['booking_no'=>'QA-'.Str::random(12),'centre_id'=>$centre->id,'user_id'=>$customer->id,'customer_name'=>$customer->name,'customer_phone'=>$customer->phone,'event_date'=>now()->addDays(20)->toDateString(),'session_type'=>'full_day','paid_amount'=>1000,'total_amount'=>1000,'status'=>'confirmed']);
        Payment::create(['booking_id'=>$booking->id,'transaction_id'=>'QA-'.Str::random(12),'payment_method'=>'bKash','amount'=>1000,'status'=>'paid','paid_at'=>now()]);
        return $booking;
    }

    public function test_application_generated_only_on_demand_is_idempotent_encrypted_and_does_not_refund(): void
    {
        [,$customer,$centre]=$this->fixture();$booking=$this->paidBooking($centre,$customer);
        $this->withToken($customer->api_token)->getJson('/api/customer/refund-applications')->assertOk()->assertJsonCount(0,'data');
        $before=$booking->fresh()->getAttributes();$paymentBefore=$booking->payment->getAttributes();
        $payload=['reason'=>'Synthetic QA','refund_method'=>'bKash','account_number'=>'01900000000'];
        $response=$this->withToken($customer->api_token)->postJson('/api/customer/bookings/'.$booking->booking_no.'/refund-application',$payload)->assertOk()->assertJsonPath('data.snapshot.booking_no',$booking->booking_no)->assertJsonPath('data.account_number','01900000000');
        $id=$response->json('data.id');
        $this->withToken($customer->api_token)->postJson('/api/customer/bookings/'.$booking->booking_no.'/refund-application',$payload)->assertOk()->assertJsonPath('data.id',$id);
        $this->assertDatabaseCount('refund_applications',1);
        $this->assertNotSame('01900000000',DB::table('refund_applications')->value('account_number'));
        $this->assertSame($before,$booking->fresh()->getAttributes());$this->assertSame($paymentBefore,$booking->payment()->first()->getAttributes());
        $this->withToken($customer->api_token)->getJson('/api/customer/refund-applications')->assertOk()->assertJsonCount(1,'data');
    }

    public function test_application_scope_bank_validation_and_admin_centre_filter(): void
    {
        [,$customer,$centre]=$this->fixture();$booking=$this->paidBooking($centre,$customer);
        $other=User::factory()->create(['role'=>'customer','api_token'=>Str::random(72)]);
        $payload=['reason'=>'QA','refund_method'=>'Bank Transfer','account_number'=>'1234567890'];
        $this->withToken($customer->api_token)->postJson('/api/customer/bookings/'.$booking->booking_no.'/refund-application',$payload)->assertUnprocessable();
        $payload['account_name']='QA account';
        $this->withToken($other->api_token)->postJson('/api/customer/bookings/'.$booking->booking_no.'/refund-application',$payload)->assertNotFound();
        $this->withToken($customer->api_token)->postJson('/api/customer/bookings/'.$booking->booking_no.'/refund-application',$payload)->assertOk();
        $this->withToken($other->api_token)->getJson('/api/customer/refund-applications')->assertJsonCount(0,'data');
        $this->withToken($customer->api_token)->getJson('/api/admin/refund-applications?centre_id='.$centre->id)->assertForbidden();
        $admin=User::factory()->create(['role'=>'admin','api_token'=>Str::random(72)]);
        $this->withToken($admin->api_token)->getJson('/api/admin/refund-applications')->assertUnprocessable();
        $this->withToken($admin->api_token)->getJson('/api/admin/refund-applications?centre_id='.$centre->id)->assertOk()->assertJsonCount(1,'data.data');
        $otherCentre=CommunityCentre::create(['name'=>'Other','slug'=>Str::random(12),'area'=>'QA','status'=>'active']);
        $this->withToken($admin->api_token)->getJson('/api/admin/refund-applications?centre_id='.$otherCentre->id)->assertOk()->assertJsonCount(0,'data.data');
    }

    public function test_unpaid_booking_cannot_generate_application(): void
    {
        [,$customer,$centre]=$this->fixture();$booking=$this->paidBooking($centre,$customer);$booking->update(['paid_amount'=>0]);
        $this->withToken($customer->api_token)->postJson('/api/customer/bookings/'.$booking->booking_no.'/refund-application',['reason'=>'QA','refund_method'=>'bKash','account_number'=>'01900000000'])->assertUnprocessable();
        $this->assertDatabaseCount('refund_applications',0);
    }
}
