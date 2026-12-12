import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import MyApplications from '../src/pages/MyApplications';
import BillItemsEditor from '../src/components/BillItemsEditor';
import BillBreakdown from '../src/components/BillBreakdown';
import AdminRefundApplications from '../src/components/AdminRefundApplications';
import CentreCard from '../src/components/CentreCard';
import LanguageSwitcher from '../src/components/LanguageSwitcher';
import { useAuthStore } from '../src/store/authStore';
import { useLangStore } from '../src/store/langStore';
import api from '../src/services/api';
import hall from '../src/assets/booking-hall.jpg';
import '../src/index.css';

if (!import.meta.env.DEV) throw Error('Development-only synthetic QA fixture');
// Avoid changing an existing local login: this store is not persisted by this fixture.
useAuthStore.persist.setOptions({ name: 'qa:document-changes:auth' });
useAuthStore.setState({ user: { id: 90001, role: 'customer', name: 'Synthetic QA', phone: '01900000000' }, token: 'synthetic-only' });
const centre={id:90001,slug:'synthetic-qa',name:'Synthetic Venue',area:'QA ward',capacity:100,starting_price:1000,rating:0,facilities:[],cover_image:hall,images:[]};
const booking={id:90001,booking_no:'QA-DOC-0001',centre,event_date:'2027-01-01',customer_name:'Synthetic QA',customer_phone:'01900000000',paid_amount:1128.75,refundable_amount:1128.75,refunded_amount:0,total_amount:1128.75,created_at:'2026-12-09',payment_method:'bKash'};
let records=[];
api.defaults.adapter=async config=>{
  let data;
  if(config.url==='/customer/bookings')data={data:[booking]};
  else if(config.url==='/customer/refund-applications')data={data:records};
  else if(config.url.endsWith('/refund-application')){const fields=JSON.parse(config.data);const record={id:90001,booking_id:booking.id,centre_id:centre.id,snapshot:{...booking,application_date:'2026-12-09'},...fields};records=[record];data={data:record};}
  else if(config.url==='/admin/refund-applications')data={data:{data:records,current_page:1,last_page:1}};
  else throw Error('Unmocked QA endpoint '+config.url);
  return {data,status:200,statusText:'OK',headers:{},config};
};
function Fixture(){
  const [view,setView]=useState('applications');const [items,setItems]=useState([{label:'Electricity',label_bn:'বিদ্যুৎ বিল',amounts:{half_day_morning:100,half_day_evening:150,full_day:250}}]);
  const lang=useLangStore(s=>s.lang);
  const quote={bill_breakdown:[{date:'2027-01-01',session_type:'half_day_morning',lines:[{label:'Hall rent (inclusive)',label_bn:'হলভাড়া (প্রযোজ্য করসহ)',amount:1028.75},{label:'Electricity',label_bn:'বিদ্যুৎ বিল',amount:100}]}]};
  return <MemoryRouter><main className="mx-auto max-w-5xl p-4"><header className="flex flex-wrap items-center gap-3 border-b pb-4"><h1 className="font-semibold">Synthetic document QA</h1><LanguageSwitcher />{['applications','pricing','admin','discovery'].map(v=><button key={v} className="min-h-11 px-3" onClick={()=>setView(v)}>{v}</button>)}</header>
    {view==='applications'?<MyApplications />:view==='pricing'?<div className="mx-auto mt-5 max-w-sm space-y-6"><BillItemsEditor value={items} onChange={setItems}/><BillBreakdown value={quote}/><p>{lang==='bn'?'মোট':'Total'}: ৳1,128.75</p></div>:view==='admin'?<AdminRefundApplications centres={[centre]}/>:<div className="mt-5 max-w-sm"><CentreCard centre={centre}/></div>}
  </main></MemoryRouter>;
}
createRoot(document.getElementById('root')).render(<Fixture />);
