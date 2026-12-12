<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RefundApplication extends Model
{
    protected $guarded = [];
    protected $casts = ['snapshot' => 'array', 'account_number' => 'encrypted', 'account_name' => 'encrypted'];

    public function booking() { return $this->belongsTo(Booking::class); }
    public function centre() { return $this->belongsTo(CommunityCentre::class, 'centre_id'); }
}
