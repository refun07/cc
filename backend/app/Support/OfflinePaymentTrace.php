<?php

namespace App\Support;

use App\Models\Booking;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class OfflinePaymentTrace
{
    public static function fromRequest(Request $request, string $method): array
    {
        $data = $request->validate([
            'external_reference' => [Rule::requiredIf($method !== 'Cash'), 'nullable', 'string', 'max:255', 'regex:/^[^\x00-\x1F\x7F]+$/u'],
            'proof' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:5120'],
        ]);
        $proof = $request->file('proof');
        if ($proof) {
            $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($proof->getRealPath());
            $image = str_starts_with((string) $mime, 'image/');
            if (!in_array($mime, ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'], true)
                || ($image && !@getimagesize($proof->getRealPath()))) {
                throw ValidationException::withMessages(['proof' => 'Choose a valid PDF, JPG, PNG or WebP payment slip.']);
            }
        }
        return [
            'external_reference' => trim($data['external_reference'] ?? '') ?: null,
            'recorded_by' => $request->user()?->id,
            'recorded_by_name' => $request->user()?->name,
            'funds_held_by' => 'centre',
            'proof' => $proof,
        ];
    }

    public static function canAccess(User $user, Booking $booking, bool $write = true): bool
    {
        return match ($user->role) {
            'admin' => true,
            'owner' => $booking->centre?->owner_id === $user->id,
            'area_admin' => filled($user->area_scope) && $booking->centre?->working_area === $user->area_scope,
            'caretaker' => $user->coordinatesCentre($booking->centre_id)
                && ($user->hasCoordinatorPermission('bookings.create') || (!$write && $user->hasCoordinatorPermission('bookings.view'))),
            default => !$write && $booking->user_id === $user->id,
        };
    }

    public static function referenceKey(string $method, ?string $reference): ?string
    {
        return filled($reference) ? hash('sha256', mb_strtolower(trim($method)).'|'.mb_strtoupper(trim($reference))) : null;
    }
}
