import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import OwnerProfile from '../src/pages/owner/OwnerProfile';
import LanguageSwitcher from '../src/components/LanguageSwitcher';
import Toaster from '../src/components/Toaster';
import api from '../src/services/api';
import { useT } from '../src/store/langStore';
import { applyAutoTranslate } from '../src/i18n/autoTranslate';
import hall from '../src/assets/booking-hall.jpg';
import '../src/index.css';

if (!import.meta.env.DEV) throw new Error('Development-only QA fixture');
const key = 'qa:venue-profile:20261106';
let centre = JSON.parse(localStorage.getItem(key) || 'null') || { id: 1, slug: 'qa-venue', name: 'QA Venue', area: 'QA Area', address: 'Synthetic address', description: '', capacity: 500, base_price: 10000, half_day_price: 10000, morning_price: 11000, evening_price: 12000, full_day_price: 22000, cover_image: hall, images: [], facilities: [], working_area: 'zone-qa', booking_prefix: 'TEST' };
const save = () => localStorage.setItem(key, JSON.stringify(centre));
let lastUpload = null;
const photoUrl = (file) => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
api.defaults.adapter = async (config) => {
  let data;
  if (config.url === '/owner/profile' && config.method === 'get') data = { data: centre };
  else if (config.url === '/owner/profile' && config.method === 'patch') { centre = { ...centre, ...JSON.parse(config.data) }; save(); data = { data: centre }; }
  else if (config.url === '/owner/floors') data = { data: [] };
  else if (['/owner/profile/cover', '/owner/profile/gallery'].includes(config.url)) {
    const file = config.data.get('file');
    lastUpload = { bytes: file.size, type: file.type };
    const url = await photoUrl(file);
    if (config.url.endsWith('cover')) { centre.cover_image = url; data = { url }; }
    else { const image = { id: Date.now(), image_path: url }; centre = { ...centre, images: [...centre.images, image] }; data = { data: image }; }
    save();
  } else throw new Error('Unmocked QA endpoint: '+config.url);
  return { data, status: 200, statusText: 'OK', headers: {}, config };
};

function Fixture() {
  const { lang } = useT();
  const [status, setStatus] = useState('');
  useEffect(() => { document.documentElement.lang = lang; applyAutoTranslate(lang); }, [lang]);
  return <main className="mx-auto max-w-7xl px-4 py-5"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h1 className="text-lg font-semibold">Synthetic venue QA</h1><LanguageSwitcher /><button onClick={() => setStatus(JSON.stringify({ ...lastUpload, description: centre.description, morning: centre.morning_price, evening: centre.evening_price, full: centre.full_day_price }))}>Inspect saved test data</button></div><output data-no-translate className="block break-words">{status}</output><OwnerProfile /><Toaster /></main>;
}
createRoot(document.getElementById('root')).render(<Fixture />);
