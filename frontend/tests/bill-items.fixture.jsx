import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import BillItemsEditor from '../src/components/BillItemsEditor';
import { useLangStore } from '../src/store/langStore';
import '../src/index.css';
if (!import.meta.env.DEV) throw Error('Development-only fixture');
function Fixture() {
  const [rows, setRows] = useState([{label:'Electricity bill',label_bn:'বিদ্যুৎ বিল',amounts:{half_day_morning:100,half_day_evening:200,full_day:300}}]);
  const [saved,setSaved] = useState('');
  return <main className="mx-auto max-w-3xl bg-white p-4 sm:p-8"><div className="mb-6 flex gap-4"><button onClick={()=>useLangStore.getState().setLang('bn')}>বাংলা</button><button onClick={()=>useLangStore.getState().setLang('en')}>English</button></div><form onSubmit={e=>{e.preventDefault();setSaved(JSON.stringify(rows));}}><BillItemsEditor value={rows} onChange={setRows}/><button className="btn-primary mt-4" type="submit">Save</button><output className="mt-4 block break-all" data-no-translate>{saved}</output></form></main>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
