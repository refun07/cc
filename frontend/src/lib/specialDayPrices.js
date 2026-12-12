export function datedSessionPrice(centre, floor, session, date) {
  const regular = session === 'full_day' ? floor?.full_day_price ?? centre?.full_day_price
    : session === 'half_day_evening' ? floor?.evening_price ?? centre?.evening_price ?? centre?.half_day_price
      : floor?.morning_price ?? centre?.morning_price ?? centre?.half_day_price;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return regular;
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  const key = day === 5 ? 'friday' : day === 6 ? 'saturday' : null;
  const special = (floor || centre)?.special_prices?.[key]?.[session];
  return special !== null && special !== undefined && special !== '' ? Number(special) : regular;
}
