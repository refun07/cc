<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CentreDecorator extends Model
{
    protected $guarded = [];
    protected $casts = ['estimate_items' => 'array'];

    public function centre()
    {
        return $this->belongsTo(CommunityCentre::class, 'centre_id');
    }
}
