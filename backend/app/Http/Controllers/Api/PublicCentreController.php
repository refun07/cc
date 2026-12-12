<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CentreDetailResource;
use App\Http\Resources\CentreListResource;
use App\Models\CommunityCentre;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PublicCentreController extends Controller
{
    public function index(Request $request)
    {
        $query = CommunityCentre::query()
            ->where('status', 'active')
            ->with('facilities', 'images');

        if ($area = $request->query('area')) {
            $query->where('area', 'like', "%{$area}%");
        }

        if ($search = $request->query('q')) {
            $query->where(fn ($w) => $w->where('name', 'like', "%{$search}%")
                ->orWhere('area', 'like', "%{$search}%"));
        }

        if ($guests = $request->query('guests')) {
            $query->where('capacity', '>=', (int) $guests);
        }

        $startingPrice = "CASE WHEN COALESCE(morning_price, half_day_price) <= COALESCE(evening_price, half_day_price) AND COALESCE(morning_price, half_day_price) <= full_day_price THEN COALESCE(morning_price, half_day_price) WHEN COALESCE(evening_price, half_day_price) <= full_day_price THEN COALESCE(evening_price, half_day_price) ELSE full_day_price END";

        if ($request->filled('max_price')) {
            $max = $request->query('max_price');
            $query->whereRaw("($startingPrice) <= CAST(? AS DECIMAL(12, 2))", [(float) $max]);
        }

        if ($request->query('verified') === 'true') {
            $query->where('is_verified', true);
        }

        $sort = $request->query('sort', 'rating');
        match ($sort) {
            'price_low' => $query->orderByRaw($startingPrice),
            'price_high' => $query->orderByDesc('full_day_price'),
            default => $query->orderByDesc('rating'),
        };

        $centres = $query->paginate(12);

        return CentreListResource::collection($centres);
    }

    public function areas()
    {
        $areas = CommunityCentre::where('status', 'active')->orderBy('area')->pluck('area')
            ->map(fn ($area) => trim((string) $area))->filter(fn ($area) => $area !== '')->unique()->values();

        return response()->json(['data' => $areas])->header('Cache-Control', 'no-store, private');
    }

    public function show(CommunityCentre $centre)
    {
        $centre->load('images', 'facilities', 'floors', 'decorators');

        return new CentreDetailResource($centre);
    }

    public function availability(Request $request, CommunityCentre $centre)
    {
        $slots = $this->slots($centre, $request->query('floor_id') ?: null, $request->query('from'), $request->query('to'));

        foreach ($this->bookedDates($centre, $request->query('floor_id') ?: null, $request->query('from'), $request->query('to')) as $slot) {
            $slots[$slot['date'].'|'.$slot['session_type']] = $slot;
        }

        return response()->json(['data' => $slots->values()]);
    }

    /**
     * Per-date availability map for the booking calendar.
     * Returns, for each date, which of the 3 sessions are open.
     */
    public function calendar(Request $request, CommunityCentre $centre)
    {
        $from = $request->query('from', now()->format('Y-m-d'));
        $to = $request->query('to', now()->addDays(60)->format('Y-m-d'));

        $slots = $this->slots($centre, $request->query('floor_id') ?: null, $from, $to);

        foreach ($this->bookedDates($centre, $request->query('floor_id') ?: null, $from, $to) as $slot) {
            $slots[$slot['date'].'|'.$slot['session_type']] = $slot;
        }

        $slots = $slots->values()
            ->groupBy('date');

        $days = [];
        foreach ($slots as $date => $daySlots) {
            $byType = $daySlots->keyBy('session_type');
            $open = fn ($t) => ! isset($byType[$t]) || $byType[$t]['status'] === 'available';

            $fullOpen = $open('full_day') && $open('half_day_morning') && $open('half_day_evening');
            $morningOpen = $open('half_day_morning') && $open('full_day');
            $eveningOpen = $open('half_day_evening') && $open('full_day');

            $days[] = [
                'date' => $date,
                'full_day' => $fullOpen,
                'half_day_morning' => $morningOpen,
                'half_day_evening' => $eveningOpen,
                'any' => $fullOpen || $morningOpen || $eveningOpen,
            ];
        }

        return response()->json(['data' => $days]);
    }

    private function bookedDates(CommunityCentre $centre, ?string $floorId, ?string $from, ?string $to)
    {
        $dates = $this->forUnit(DB::table('booking_dates')
            ->join('bookings', 'bookings.id', '=', 'booking_dates.booking_id')
            ->where('bookings.centre_id', $centre->id)
            ->whereNotIn('bookings.status', ['cancelled', 'refunded']), $floorId, 'bookings.centre_floor_id')
            ->when($from, fn ($query) => $query->whereDate('booking_dates.date', '>=', $from))
            ->when($to, fn ($query) => $query->whereDate('booking_dates.date', '<=', $to))
            ->get(['booking_dates.date', 'booking_dates.session_type']);

        $legacy = $this->forUnit(DB::table('bookings')->where('centre_id', $centre->id)
            ->whereNotIn('status', ['cancelled', 'refunded'])
            ->whereNotExists(fn ($query) => $query->selectRaw('1')->from('booking_dates')->whereColumn('booking_dates.booking_id', 'bookings.id')), $floorId, 'centre_floor_id')
            ->when($from, fn ($query) => $query->whereDate('event_date', '>=', $from))
            ->when($to, fn ($query) => $query->whereDate('event_date', '<=', $to))
            ->get(['event_date as date', 'session_type']);

        return $dates->concat($legacy)
            ->map(fn ($row) => [
                'date' => $row->date,
                'session_type' => $row->session_type,
                'status' => 'booked',
            ]);
    }

    private function forUnit($query, ?string $floorId, string $column)
    {
        // A whole-venue record overlaps every floor; no floor means the whole venue.
        return $query->when($floorId !== null, fn ($query) => $query->where(fn ($unit) => $unit
            ->where($column, $floorId)->orWhereNull($column)));
    }

    private function slots(CommunityCentre $centre, ?string $floorId, ?string $from, ?string $to)
    {
        return $this->forUnit($centre->availabilitySlots(), $floorId, 'centre_floor_id')
            ->when($from, fn ($query) => $query->whereDate('date', '>=', $from))
            ->when($to, fn ($query) => $query->whereDate('date', '<=', $to))
            ->get()->map(fn ($slot) => ['date' => $slot->date->format('Y-m-d'), 'session_type' => $slot->session_type, 'status' => $slot->status])
            ->groupBy(fn ($slot) => $slot['date'].'|'.$slot['session_type'])
            ->map(fn ($rows) => $rows->firstWhere('status', 'booked') ?? $rows->firstWhere('status', 'blocked') ?? $rows->first());
    }

    public function foodMenus(CommunityCentre $centre)
    {
        $menus = $centre->foodMenus()->where('status', 'active')->get()->map(fn ($m) => [
            'id' => $m->id,
            'name' => $m->name,
            'description' => $m->description,
            'items' => $m->items,
            'menu_type' => $m->menu_type,
            'price_per_person' => (float) $m->price_per_person,
            'min_guest_count' => $m->min_guest_count,
        ]);

        return response()->json(['data' => $menus]);
    }
}
