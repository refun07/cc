<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CommunityCentre extends Model
{
    protected $guarded = [];

    protected $attributes = [
        'booking_prefix' => 'ICCMS',
        'commission_rate' => 0,
    ];

    protected $casts = [
        'is_verified' => 'boolean',
        'base_price' => 'decimal:2',
        'half_day_price' => 'decimal:2',
        'morning_price' => 'decimal:2',
        'evening_price' => 'decimal:2',
        'full_day_price' => 'decimal:2',
        'commission_rate' => 'decimal:2',
        'rating' => 'decimal:2',
        'special_prices' => 'array',
        'bill_items' => 'array',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $centre) {
            if (blank($centre->working_area)) {
                $centre->working_area = $centre->area;
            }
        });
    }

    public function sessionPrice(string $session, ?CentreFloor $floor = null, ?string $date = null): float
    {
        if ($date !== null) {
            $day = strtolower(\Carbon\CarbonImmutable::parse($date, 'Asia/Dhaka')->format('l'));
            if (in_array($day, ['friday', 'saturday'], true)) {
                // A blank override uses this floor/centre's normal session rate.
                $special = ($floor ? $floor->special_prices : $this->special_prices)[$day][$session] ?? null;
                if ($special !== null && $special !== '') {
                    return (float) $special;
                }
            }
        }
        if ($session === 'full_day') {
            return (float) ($floor && $floor->full_day_price > 0 ? $floor->full_day_price : $this->full_day_price);
        }
        $field = $session === 'half_day_evening' ? 'evening_price' : 'morning_price';
        if ($floor && $floor->$field !== null) {
            return (float) $floor->$field;
        }
        if ($floor && $floor->half_day_price > 0) {
            return (float) $floor->half_day_price;
        }
        return (float) ($this->$field ?? $this->half_day_price);
    }

    public function owner()
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function images()
    {
        return $this->hasMany(CentreImage::class, 'centre_id')->orderBy('sort_order');
    }

    public function floors()
    {
        return $this->hasMany(CentreFloor::class, 'centre_id')->orderBy('sort_order')->orderBy('id');
    }

    /** Active, bookable floors. Empty means the venue is booked as a single unit. */
    public function activeFloors()
    {
        return $this->floors()->where('status', 'active');
    }

    public function facilities()
    {
        return $this->hasMany(CentreFacility::class, 'centre_id');
    }

    public function foodMenus()
    {
        return $this->hasMany(FoodMenu::class, 'centre_id');
    }

    public function decorators()
    {
        return $this->hasMany(CentreDecorator::class, 'centre_id');
    }

    public function availabilitySlots()
    {
        return $this->hasMany(AvailabilitySlot::class, 'centre_id');
    }

    public function bookings()
    {
        return $this->hasMany(Booking::class, 'centre_id');
    }

    public function settlements()
    {
        return $this->hasMany(Settlement::class, 'centre_id');
    }

    public function getRouteKeyName(): string
    {
        return 'slug';
    }
}
