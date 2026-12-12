import { useState } from 'react';
import { useT } from '../store/langStore';
import { prepareVenuePhoto } from '../lib/venuePhoto';

export default function PaymentEvidenceFields({ method, reference, onReference, proof, onProof, disabled, onPreparing }) {
  const { lang } = useT();
  const [error, setError] = useState('');
  const [preparing, setPreparing] = useState(false);
  const tr = (en, bn) => lang === 'bn' ? bn : en;
  const pick = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');setPreparing(true);onPreparing?.(true);onProof(null);
    try {
      if (file.size > 24 * 1024 * 1024) throw new Error(tr('Choose a file smaller than 24 MB.', '২৪ এমবির চেয়ে ছোট ফাইল বাছুন।'));
      if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        if (file.size > 5 * 1024 * 1024) throw new Error(tr('Choose a PDF smaller than 5 MB.', '৫ এমবির চেয়ে ছোট পিডিএফ বাছুন।'));
        onProof(file);
      } else if (['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size <= 5 * 1024 * 1024) {
        onProof(file);
      } else {
        const image = await prepareVenuePhoto(file);
        onProof(new File([image], 'payment-slip.jpg', { type: 'image/jpeg' }));
      }
    } catch (requestError) { setError(requestError.message); }
    finally {setPreparing(false);onPreparing?.(false);event.target.value='';}
  };
  return <fieldset disabled={disabled || preparing} className="min-w-0 space-y-3">
    <label className="block text-sm font-medium text-slate-700">{tr('Bank slip / transaction reference', 'ব্যাংক স্লিপ / লেনদেনের রেফারেন্স')}{method !== 'Cash' && ' *'}
      <input value={reference} onChange={(event) => onReference(event.target.value)} required={method !== 'Cash'} maxLength={255} autoComplete="off" className="input mt-1 w-full" />
    </label>
    <label className="block text-sm font-medium text-slate-700">{tr('Payment slip (optional)', 'পেমেন্ট স্লিপ (ঐচ্ছিক)')}
      <input type="file" accept="image/*,.heic,.heif,application/pdf" onChange={pick} className="mt-1 block w-full min-w-0 text-sm file:mr-3 file:rounded-md file:border file:bg-white file:px-3 file:py-2" />
    </label>
    {preparing && <p role="status" className="text-sm text-slate-500">{tr('Preparing…', 'প্রস্তুত হচ্ছে…')}</p>}
    {proof && <p className="break-words text-xs text-slate-600" data-no-translate>{proof.name}</p>}
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
  </fieldset>;
}
