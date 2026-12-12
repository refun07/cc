<?php

namespace App\Models;

use App\Support\PaymentMethod;
use Illuminate\Database\Eloquent\Model;

class SettlementItem extends Model
{
    protected $guarded = [];

    public function receipt()
    {
        return $this->belongsTo(PaymentReceipt::class, 'payment_receipt_id');
    }

    public function scopeCentreCash($query)
    {
        return $query->where(function ($q) {
            $q->whereHas('receipt', fn ($r) => $r->where(fn ($collected) => $collected->whereRaw(PaymentMethod::normalizedSql()." = 'cash'")->orWhere('funds_held_by', 'centre')))
                ->orWhere(function ($legacy) {
                    $legacy->whereNull('payment_receipt_id')->whereHas('booking', function ($booking) {
                        $booking->whereHas('payment', fn ($p) => $p->whereRaw(PaymentMethod::normalizedSql()." = 'cash'"))
                            ->orWhereIn('id', PaymentReceipt::where(fn ($r) => $r->whereRaw(PaymentMethod::normalizedSql()." = 'cash'")->orWhere('funds_held_by', 'centre'))->select('booking_id'));
                    });
                });
        });
    }

    public function settlement()
    {
        return $this->belongsTo(Settlement::class);
    }

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }
}
