import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import Home from '../src/pages/Home';
import api from '../src/services/api';
import '../src/index.css';

if (!import.meta.env.DEV) throw new Error('Development-only QA fixture');
let events = 0, weight = 0;
api.defaults.adapter = async (config) => {
  let data;
  if (config.url === '/homepage') data = { data: { stats: [
    { id: 'centres', value: 1 }, { id: 'events', value: events },
    { id: 'areas', value: 1 }, { id: 'waste', value: weight },
  ] } };
  else if (config.url === '/centres') data = { data: [] };
  else throw new Error('Unmocked QA endpoint: '+config.url);
  return { data, status: 200, statusText: 'OK', headers: {}, config };
};
function Fixture() {
  const [result, setResult] = useState('Synthetic totals ready');
  return <BrowserRouter><header className="flex flex-wrap gap-4 bg-white p-4">
    <button onClick={() => { events = 1; setResult('QA database: 1 completed event'); }}>Complete synthetic event</button>
    <button onClick={() => { weight = 20.25; setResult('QA database: 20.25 kg recycled'); }}>Recycle synthetic waste</button>
    <output>{result}</output>
  </header><Home /></BrowserRouter>;
}
createRoot(document.getElementById('root')).render(<Fixture />);
