import { useT } from '../store/langStore';

export default function SpecialDayPrices({ value, onChange }) {
  const { lang } = useT();
  const bn = lang === 'bn';
  const sessions = [['half_day_morning', bn ? 'সকাল' : 'Morning'], ['half_day_evening', bn ? 'সন্ধ্যা' : 'Evening'], ['full_day', bn ? 'পুরো দিন' : 'Full day']];
  return <fieldset className="min-w-0 space-y-3 border-t border-slate-200 pt-4" data-no-translate>
    <legend className="text-sm font-semibold text-slate-800">{bn ? 'বিশেষ দিনের ভাড়া (ঐচ্ছিক)' : 'Special-day prices (optional)'}</legend>
    <p className="text-xs leading-relaxed text-slate-500">{bn ? 'কোনো ঘর ফাঁকা রাখলে সেই সেশনের নিয়মিত ভাড়া প্রযোজ্য হবে।' : 'Leave a field blank to use the regular price for that session.'}</p>
    {['friday', 'saturday'].map((day) => <div key={day} className="space-y-2">
      <h3 className="text-sm font-semibold text-slate-700">{day === 'friday' ? (bn ? 'শুক্রবার' : 'Friday') : (bn ? 'শনিবার' : 'Saturday')}</h3>
      <div className="grid min-w-0 gap-2">
        {sessions.map(([session, label]) => <label key={session} className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-center gap-2 text-xs text-slate-600"><span>{label} (৳)</span>
          <input aria-label={`${day === 'friday' ? (bn ? 'শুক্রবার' : 'Friday') : (bn ? 'শনিবার' : 'Saturday')} ${label}`} type="number" min="0" max="9999999999.99" step="0.01" className="input min-h-11 w-full min-w-0" placeholder={bn ? 'নিয়মিত ভাড়া' : 'Regular price'} value={value?.[day]?.[session] ?? ''} onChange={(event) => onChange({ ...value, [day]: { ...value?.[day], [session]: event.target.value === '' ? null : Number(event.target.value) } })} />
        </label>)}
      </div>
    </div>)}
  </fieldset>;
}
