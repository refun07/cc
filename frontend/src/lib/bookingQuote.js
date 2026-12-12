const sessions = ['half_day_morning', 'half_day_evening', 'full_day'];

export function bookingToday(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en', { timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now).map(p => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function validBookingDate(value, today = bookingToday()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '') || value < today) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function restoreBookingSelection(saved, centre, today = bookingToday()) {
  const floor = centre.floors?.find(f => String(f.id) === String(saved.floorId)) || centre.floors?.[0] || null;
  const floorChanged = saved.floorId != null && String(floor?.id) !== String(saved.floorId);
  const capacity = Number(floor?.capacity || centre.capacity) || Infinity;
  const requestedGuests = Number(saved.guestCount);
  const guestCount = Math.max(1, Math.min(capacity, Number.isFinite(requestedGuests) && requestedGuests > 0 ? Math.floor(requestedGuests) : 100));
  let resetDates = false;
  const rows = (saved.bookingDates?.length ? saved.bookingDates : [{ date: saved.eventDate, session_type: saved.sessionType }]).slice(0, 30).map(row => {
    const validDate = validBookingDate(row.date, today);
    if (!validDate && row.date) resetDates = true;
    return { date: validDate ? row.date : '', session_type: validDate && !floorChanged && saved.sessionSelectionVersion === 1 && sessions.includes(row.session_type) ? row.session_type : '' };
  });
  return { floorId: floor?.id ?? null, guestCount, rows, changed: resetDates || floorChanged };
}

export function bookingQuoteError(error, lang = 'en') {
  const errors = error?.response?.data?.errors || {};
  const keys = Object.keys(errors);
  const bn = lang === 'bn';
  if (keys.some(key => key.startsWith('booking_dates') || key === 'event_date')) return bn ? 'অনুষ্ঠানের জন্য আজ বা পরের কোনো তারিখ এবং সেশন বেছে নিন।' : 'Choose today or a future event date and select its session.';
  if (keys.includes('guest_count')) return bn ? 'এই ফ্লোরের ধারণক্ষমতা অনুযায়ী অতিথির সংখ্যা দিন।' : 'Enter a valid guest count within this floor’s capacity.';
  if (keys.includes('centre_floor_id')) return bn ? 'এই কেন্দ্রের একটি চালু ফ্লোর আবার বেছে নিন।' : 'Choose an active floor at this centre again.';
  if (keys.includes('bill_items')) return bn ? 'কেন্দ্রের খরচের মোট অনুমোদিত সীমা ছাড়িয়েছে। কেন্দ্রের সঙ্গে যোগাযোগ করুন।' : 'This centre’s combined charges exceed the supported limit. Please contact the centre.';
  return keys.length ? (Object.values(errors).flat().find(value => typeof value === 'string') || error.response.data.message)
    : bn ? 'এখন ভাড়া হিসাব করা যাচ্ছে না। সংযোগ দেখে আবার চেষ্টা করুন।' : 'Could not calculate the booking price. Check your connection and retry.';
}
