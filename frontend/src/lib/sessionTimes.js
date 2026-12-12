export const SESSION_TIMES = {
  half_day_morning: { en: '8:00 AM – 4:00 PM', bn: 'সকাল ৮টা থেকে বিকেল ৪টা' },
  half_day_evening: { en: '4:00 PM – 12:00 midnight', bn: 'বিকেল ৪টা থেকে রাত ১২টা' },
  full_day: { en: '8:00 AM – 12:00 midnight', bn: 'সকাল ৮টা থেকে রাত ১২টা' },
};
export const sessionTime = (session, lang = 'en') => SESSION_TIMES[session]?.[lang] || '';
export const sessionName = (session, lang = 'en') => ({
  half_day_morning: {en:'Morning',bn:'সকাল'},half_day_evening:{en:'Evening',bn:'সন্ধ্যা'},full_day:{en:'Full day',bn:'পুরো দিন'},
})[session]?.[lang] || session;
