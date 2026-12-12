<?php

namespace App\Support;

class SpecialDayPrices
{
    public static function rules(): array
    {
        $rules = ['special_prices' => ['nullable', 'array:friday,saturday']];
        foreach (['friday', 'saturday'] as $day) {
            $rules['special_prices.'.$day] = ['nullable', 'array:half_day_morning,half_day_evening,full_day'];
            foreach (['half_day_morning', 'half_day_evening', 'full_day'] as $session) {
                $rules['special_prices.'.$day.'.'.$session] = ['nullable', 'numeric', 'min:0', 'max:9999999999.99', 'decimal:0,2'];
            }
        }

        return $rules;
    }
}
