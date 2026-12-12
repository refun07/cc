<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\{Booking, RefundApplication};
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RefundApplicationController extends Controller
{
    public function index(Request $request)
    {
        $rows = RefundApplication::where('user_id', $request->user()->id)->latest()->get();
        return response()->json(['data' => $rows])->header('Cache-Control', 'no-store, private');
    }

    public function store(Request $request, string $bookingNo)
    {
        abort_unless($request->user()->role === 'customer', 403);
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:2000'],
            'refund_method' => ['required', 'in:bKash,Nagad,Bank Transfer'],
            'account_number' => ['required', 'string', 'max:100', 'regex:/^[0-9 +()\-]+$/'],
            'account_name' => ['required_if:refund_method,Bank Transfer', 'nullable', 'string', 'max:255'],
        ]);
        if ($data['refund_method'] !== 'Bank Transfer') {
            $request->validate(['account_number' => ['regex:/^01[0-9]{9}$/']]);
        }
        $application = DB::transaction(function () use ($request, $bookingNo, $data) {
            $booking = Booking::where('booking_no', $bookingNo)->where('user_id', $request->user()->id)->lockForUpdate()->firstOrFail();
            if ($existing = RefundApplication::where('booking_id', $booking->id)->first()) return $existing;
            $payment = $booking->payment()->first();
            abort_unless($payment && min((float) $booking->paid_amount, (float) $payment->amount - (float) $payment->refunded_amount) > 0, 422, 'No refundable payment on this booking.');
            return RefundApplication::create($data + [
                'booking_id' => $booking->id, 'user_id' => $request->user()->id, 'centre_id' => $booking->centre_id,
                'snapshot' => [
                    'booking_no' => $booking->booking_no, 'centre' => ['name' => $booking->centre->name],
                    'customer_name' => $request->user()->name, 'customer_phone' => $request->user()->phone,
                    'created_at' => $booking->created_at->toIso8601String(), 'application_date' => now('Asia/Dhaka')->toDateString(),
                    'cancelled_at' => $booking->cancelled_at?->toIso8601String(), 'event_date' => $booking->event_date->toDateString(),
                    'paid_amount' => (float) $booking->paid_amount, 'refunded_amount' => (float) $booking->refunded_amount,
                    'total_amount' => (float) $booking->total_amount, 'bill_breakdown' => $booking->bill_breakdown,
                    'refundable_amount' => max(min((float) $booking->paid_amount, (float) $payment->amount - (float) $payment->refunded_amount), 0),
                    'payment_method' => $payment->payment_method, 'transaction_id' => $payment->transaction_id,
                    'bill_history' => $booking->payment()->get(['transaction_id', 'payment_method', 'amount', 'refunded_amount', 'status']),
                    'receipts' => \App\Models\PaymentReceipt::where('booking_id', $booking->id)->get(['transaction_id', 'payment_method', 'amount', 'external_reference', 'created_at']),
                ],
            ]);
        });
        return response()->json(['data' => $application])->header('Cache-Control', 'no-store, private');
    }

    public function adminIndex(Request $request)
    {
        $data = $request->validate(['centre_id' => ['required', 'integer', 'exists:community_centres,id']]);
        return response()->json(['data' => RefundApplication::where('centre_id', $data['centre_id'])->latest()->paginate(20)])
            ->header('Cache-Control', 'no-store, private');
    }
}
