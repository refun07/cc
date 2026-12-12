import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import CashCollectionButton from '../src/components/CashCollectionButton';
import AdminPayments from '../src/pages/admin/AdminPayments';
import LanguageSwitcher from '../src/components/LanguageSwitcher';
import Toaster from '../src/components/Toaster';
import api from '../src/services/api';
import { useLangStore, useT } from '../src/store/langStore';
import { applyAutoTranslate } from '../src/i18n/autoTranslate';
import '../src/index.css';

if (!import.meta.env.DEV) throw new Error('Development-only QA fixture');
useLangStore.getState().setLang('en');
let booking = {booking_no:'QA-OFFLINE-ONLY',due_amount:1000,paid_amount:0,status:'payment_pending'};
let rows = [], proof = null;
api.defaults.adapter = async(config) => {
  let data;
  if (config.url === '/operations/payments/offline' || config.url === '/operations/payments/cash') {
    const fields=config.data instanceof FormData?Object.fromEntries(config.data):JSON.parse(config.data);
    if (fields.payment_method !== 'Cash' && !fields.external_reference) throw new Error('Reference required');
    proof=fields.proof || null;
    rows=[{id:1,booking_no:booking.booking_no,centre:'Synthetic centre',transaction_id:'TXN-QA-SYNTHETIC',payment_method:fields.payment_method,method:fields.payment_method,external_reference:fields.external_reference,amount:1000,recorded_by_name:'Synthetic caretaker',funds_held_by:'centre',has_proof:!!proof,source:'offline',status:'paid',paid_at:new Date().toISOString()}];
    booking={...booking,due_amount:0,paid_amount:1000,status:'confirmed'};data={data:booking};
  } else if(config.url==='/bookings/QA-OFFLINE-ONLY/payment-history') data={data:rows};
  else if(config.url==='/payments/receipts/1/proof') return {data:proof,status:200,statusText:'OK',headers:{},config};
  else if(config.url==='/admin/payments') {
    const result=rows.filter(row=>!config.params?.reference||row.external_reference.includes(config.params.reference));
    data={data:result,meta:{total:result.length,current_page:1,last_page:1},centres:[],totals:{amount:result.length*1000,vat:0,commission:0}};
  } else throw new Error('Unmocked QA endpoint: '+config.url);
  return {data,status:200,statusText:'OK',headers:{},config};
};
function Fixture(){
  const {lang}=useT();const [current,setCurrent]=useState(booking),[admin,setAdmin]=useState(false);
  useEffect(()=>{document.documentElement.lang=lang;applyAutoTranslate(lang);},[lang]);
  return <BrowserRouter><main className="mx-auto max-w-5xl space-y-6 p-4"><header className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-xl font-bold">Synthetic offline payment QA</h1><LanguageSwitcher /></header><p data-no-translate>QA-OFFLINE-ONLY · no real money</p><CashCollectionButton booking={current} onRecorded={()=>setCurrent({...booking})} /><button onClick={()=>setAdmin(true)} className="min-h-11 rounded-lg border px-3">Open admin history</button>{admin&&<AdminPayments />}<Toaster /></main></BrowserRouter>;
}
createRoot(document.getElementById('root')).render(<Fixture />);
