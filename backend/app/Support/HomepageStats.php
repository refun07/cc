<?php

namespace App\Support;

use App\Models\Booking;
use App\Models\CommunityCentre;
use App\Models\WasteStream;

class HomepageStats
{
    /** Public totals are read-only aggregates, never editable marketing claims. */
    public static function get(): array
    {
        $centres = CommunityCentre::where('status', 'active')->where('is_verified', true);
        $areas = (clone $centres)->pluck('area')->map(fn ($area) => trim((string) $area))
            ->filter()->unique()->count();

        return [
            self::metric('centres', 'Verified centres', 'যাচাইকৃত কেন্দ্র', (clone $centres)->count(), 'ShieldCheck'),
            self::metric('events', 'Completed events', 'সম্পন্ন অনুষ্ঠান', Booking::where('status', 'completed')->count(), 'CalendarDays'),
            self::metric('areas', 'Areas served', 'সেবার আওতাধীন এলাকা', $areas, 'MapPin'),
            self::metric('waste', 'Waste recycled (kg)', 'পুনর্ব্যবহৃত বর্জ্য (কেজি)',
                (float) WasteStream::where('status', 'recycled')->where('unit', 'kg')->sum('quantity'), 'Recycle'),
        ];
    }

    private static function metric(string $id, string $label, string $labelBn, int|float $value, string $icon): array
    {
        return ['id' => $id, 'label' => $label, 'label_bn' => $labelBn, 'value' => $value, 'icon' => $icon, 'suffix' => ''];
    }
}
