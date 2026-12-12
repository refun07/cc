<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\BookingResource;
use App\Models\Booking;
use App\Models\PaymentAttempt;
use App\Models\PaymentReceipt;
use App\Models\User;
use App\Services\BookingService;
use App\Services\EkpayGateway;
use App\Services\EkpayPayments;
use Illuminate\Http\Request;
use App\Support\OfflinePaymentTrace;
use Illuminate\Support\Facades\Storage;

class PaymentController extends Controller
{
    public function __construct(private EkpayPayments $ekpay, private BookingService $bookings) {}

    public function availability(Request $request, EkpayGateway $gateway)
    {
        $token = $request->bearerToken();
        $user = $token ? User::where('api_token', $token)->first() : null;

        return response()->json([
            'online_available' => $gateway->availableTo($user),
            'sandbox' => parse_url((string) config('services.ekpay.base_url'), PHP_URL_HOST) !== 'pg.ekpay.gov.bd',
        ]);
    }

    public function initiate(Request $request)
    {
        $data = $request->validate([
            'booking_no' => ['required', 'string', 'exists:bookings,booking_no'],
            'payment_option' => ['nullable', 'in:full'],
        ]);
        $booking = Booking::where('booking_no', $data['booking_no'])->firstOrFail();
        abort_unless($booking->user_id === $request->user()->id, 403);

        return response()->json([
            'redirect_url' => $this->ekpay->start($booking, $data['payment_option'] ?? 'full'),
        ]);
    }

    public function ipn(Request $request)
    {
        $transactionId = $request->input('trnx_info.mer_trnx_id');
        if (! is_string($transactionId) || ! preg_match('/^(?:DSCC[A-Z0-9]{24}|ICCMS[A-Z0-9]{23})$/', $transactionId)) {
            return response()->json(['ack_code' => 'ack002', 'ack_msg' => 'Invalid transaction'], 422);
        }

        $attempt = PaymentAttempt::where('transaction_id', $transactionId)->first();
        if (! $attempt) {
            return response()->json(['ack_code' => 'ack002', 'ack_msg' => 'Unknown transaction'], 404);
        }
        $this->ekpay->reconcile($attempt);

        return response()->json([
            'ack_code' => 'ack001',
            'ack_msg' => 'Notification received',
            'ack_timestamp' => now('Asia/Dhaka')->format('Y-m-d H:i:s').' GMT+6',
        ]);
    }

    public function returnFromGateway(Request $request, string $outcome)
    {
        abort_unless(in_array($outcome, ['success', 'failure', 'cancel'], true), 404);
        $transactionId = $request->query('trnsId');
        abort_unless(is_string($transactionId) && preg_match('/^(?:DSCC[A-Z0-9]{24}|ICCMS[A-Z0-9]{23})$/', $transactionId), 404);
        $attempt = PaymentAttempt::where('transaction_id', $transactionId)->firstOrFail();
        $status = $this->ekpay->reconcile($attempt);

        return redirect('/booking/'.$attempt->booking->booking_no.'?payment='.
            ($status === 'paid' ? 'paid' : 'pending'));
    }

    public function recordOffline(Request $request)
    {
        $data = $request->validate([
            'booking_no' => ['required', 'string', 'exists:bookings,booking_no'],
            'payment_method' => ['required', 'in:Cash,Bank Transfer,bKash'],
            'custom_payment_amount' => ['nullable', 'numeric', 'gt:0'],
            'request_key' => ['required', 'uuid'],
        ]);
        $booking = Booking::where('booking_no', $data['booking_no'])->firstOrFail();
        abort_unless($booking->centre?->owner_id === $request->user()->id, 403);
        abort_if($data['payment_method'] === 'Cash', 403, 'Only authorized operational staff can record cash payments.');

        $payment = $this->bookings->applyPayment(
            $booking,
            $data['payment_method'],
            'full',
            isset($data['custom_payment_amount']) ? (float) $data['custom_payment_amount'] : null,
            $data['request_key'],
            OfflinePaymentTrace::fromRequest($request, $data['payment_method'])
        );
        return response()->json([
            'data' => new BookingResource($booking->fresh()->load('foodItems', 'bookingDates', 'centre', 'payment')),
            'transaction_id' => $payment->transaction_id,
        ]);
    }

    public function recordCash(Request $request)
    {
        $data = $request->validate([
            'booking_no' => ['required', 'string', 'exists:bookings,booking_no'],
            'request_key' => ['required', 'uuid'],
        ]);
        $booking = Booking::where('booking_no', $data['booking_no'])->with('centre')->firstOrFail();
        $user = $request->user();
        $allowed = match ($user->role) {
            'admin' => true,
            'area_admin' => filled($user->area_scope) && $booking->centre?->working_area === $user->area_scope,
            'caretaker' => $user->hasCoordinatorPermission('bookings.create') && $user->coordinatesCentre($booking->centre_id),
            default => false,
        };
        abort_unless($allowed, 403);
        $this->bookings->applyPayment($booking, 'Cash', 'full', null, $data['request_key'], OfflinePaymentTrace::fromRequest($request, 'Cash'));
        return new BookingResource($booking->fresh()->load('centre', 'payment', 'foodItems', 'bookingDates'));
    }

    public function recordOperationalOffline(Request $request)
    {
        $data = $request->validate([
            'booking_no' => ['required', 'string', 'exists:bookings,booking_no'],
            'payment_method' => ['required', 'in:Bank Transfer,bKash'],
            'request_key' => ['required', 'uuid'],
        ]);
        $booking = Booking::where('booking_no', $data['booking_no'])->with('centre')->firstOrFail();
        abort_unless(OfflinePaymentTrace::canAccess($request->user(), $booking), 403);
        $this->bookings->applyPayment($booking, $data['payment_method'], 'full', null, $data['request_key'],
            OfflinePaymentTrace::fromRequest($request, $data['payment_method']));
        return new BookingResource($booking->fresh()->load('centre', 'payment', 'foodItems', 'bookingDates'));
    }

    public function history(Request $request, string $bookingNo)
    {
        $booking = Booking::where('booking_no', $bookingNo)->with('centre')->firstOrFail();
        abort_unless(OfflinePaymentTrace::canAccess($request->user(), $booking, false), 403);
        $rows = \App\Services\PaymentReceipts::reportQuery()->where('booking_id', $booking->id)
            ->orderBy('paid_at')->orderBy('id')->get();
        return response()->json(['data' => $rows->map(fn ($row) => [
            'id' => $row->id, 'transaction_id' => $row->transaction_id, 'payment_method' => $row->payment_method,
            'external_reference' => $row->external_reference, 'recorded_by_name' => $row->recorded_by_name,
            'amount' => (float) $row->amount, 'refunded_amount' => (float) $row->refunded_amount,
            'status' => $row->status, 'source' => $row->source, 'funds_held_by' => $row->funds_held_by,
            'paid_at' => $row->paid_at?->toIso8601String(), 'has_proof' => filled($row->proof_name),
        ])])->header('Cache-Control', 'no-store, private');
    }

    public function proof(Request $request, PaymentReceipt $receipt)
    {
        abort_unless(OfflinePaymentTrace::canAccess($request->user(), $receipt->booking, false), 403);
        abort_unless($receipt->proof_path && Storage::disk('local')->exists($receipt->proof_path), 404);
        return Storage::disk('local')->download($receipt->proof_path, $receipt->proof_name, [
            'Content-Type' => $receipt->proof_mime,
            'Cache-Control' => 'no-store, private', 'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
