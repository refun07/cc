<?php

namespace App\Support;

final class PaymentMethod
{
    public static function normalizedSql(): string
    {
        // SQL TRIM removes spaces, but imported method labels can contain tabs/newlines.
        return "LOWER(TRIM(REPLACE(REPLACE(REPLACE(payment_method, CHAR(9), ' '), CHAR(10), ' '), CHAR(13), ' ')))";
    }
}
