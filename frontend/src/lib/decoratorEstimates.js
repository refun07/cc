export const ESTIMATE_SESSIONS = ['half_day_morning', 'half_day_evening', 'full_day'];

export function decoratorEstimateTotals(items = []) {
  return Object.fromEntries(ESTIMATE_SESSIONS.map(session => {
    let cents = 0, provided = 0;
    for (const item of items) {
      const raw = item.amounts?.[session];
      if (raw == null || raw === '' || !Number.isFinite(Number(raw)) || Number(raw) < 0) continue;
      cents += Math.round(Number(raw) * 100);
      provided++;
    }
    return [session, { amount: provided ? cents / 100 : null, complete: items.length > 0 && provided === items.length }];
  }));
}
