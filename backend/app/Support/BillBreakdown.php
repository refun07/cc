<?php

namespace App\Support;

use Illuminate\Validation\ValidationException;

class BillBreakdown
{
    public static function rules(string $field = 'bill_items'): array
    {
        return [
            $field => ['nullable', 'array', 'max:20'],
            $field.'.*' => ['array:label,label_bn,amounts'],
            $field.'.*.label' => ['required', 'string', 'max:100'],
            $field.'.*.label_bn' => ['nullable', 'string', 'max:100'],
            $field.'.*.amounts' => ['required', 'array:half_day_morning,half_day_evening,full_day'],
            $field.'.*.amounts.*' => ['nullable', 'numeric', 'min:0', 'max:9999999999.99', 'decimal:0,2'],
        ];
    }

    public static function lines(array $items, string $session, float $hallRent, float $vat = 0, float $commission = 0): array
    {
        $lines = [['label' => 'Hall rent', 'label_bn' => 'হলভাড়া', 'amount' => round($hallRent, 2)]];
        foreach ($items as $item) {
            $cents = (int) round((float) ($item['amounts'][$session] ?? 0) * 100);
            $lines[] = ['label' => $item['label'], 'label_bn' => $item['label_bn'] ?? $item['label'], 'amount' => $cents / 100];
        }
        $lines[] = ['label' => 'VAT on hall rent (15%)', 'label_bn' => 'হলভাড়ার ভ্যাট (১৫%)', 'amount' => round($vat, 2)];
        if ($commission > 0) $lines[] = ['label' => 'Service charge', 'label_bn' => 'সার্ভিস চার্জ', 'amount' => round($commission, 2)];
        return $lines;
    }

    public static function additionalAmount(array $items, string $session): float
    {
        return array_sum(array_map(fn ($item) => (int) round((float) ($item['amounts'][$session] ?? 0) * 100), $items)) / 100;
    }

    public static function assertFits(\App\Models\CommunityCentre $centre, ?\App\Models\CentreFloor $floor = null): void
    {
        $items = $floor?->bill_items ?? $centre->bill_items ?? [];
        foreach (['half_day_morning', 'half_day_evening', 'full_day'] as $session) {
            $rates = [$centre->sessionPrice($session, $floor)];
            foreach (['friday', 'saturday'] as $day) {
                $special = ($floor ? $floor->special_prices : $centre->special_prices)[$day][$session] ?? null;
                if ($special !== null) $rates[] = (float) $special;
            }
            $rate = max($rates); $fee = round($rate * (float) ($centre->commission_rate ?? 0) / 100, 2);
            $total = $rate + self::additionalAmount($items, $session) + $fee + round($rate * \App\Services\BookingService::VAT_RATE, 2);
            if ($total > 9999999999.99) throw ValidationException::withMessages(['bill_items' => 'The combined charges exceed the supported booking total.']);
        }
    }
}
