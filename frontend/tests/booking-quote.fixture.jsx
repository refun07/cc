import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import CentreDetail from '../src/pages/CentreDetail';
import { useBookingStore } from '../src/store/bookingStore';
import { bookingToday } from '../src/lib/bookingQuote';
import { addCalendarDays } from '../src/lib/bookingDates';
import api from '../src/services/api';
import '../src/index.css';

if(!import.meta.env.DEV)throw Error('Development-only synthetic fixture');
useBookingStore.persist.setOptions({name:'qa:booking-quote-draft'});
useBookingStore.setState({draft:{centre:{slug:'quote-qa'},floorId:99,guestCount:999,sessionSelectionVersion:1,bookingDates:[{date:addCalendarDays(bookingToday(),-1),session_type:'full_day'}]}});
let failNext=true;const attempts=[];
const centre={id:90002,slug:'quote-qa',name:'Synthetic quote QA',capacity:200,area:'QA',half_day_price:1000,morning_price:1000,evening_price:1000,full_day_price:2000,starting_price:1000,images:[],facilities:[],decorators:[],floors:[{id:10,name:'QA floor',capacity:200,morning_price:1000,evening_price:1000,full_day_price:2000}]};
api.defaults.adapter=async(config)=>{
  let data;
  if(config.url==='/centres/quote-qa')data={data:centre};
  else if(config.url==='/centres/quote-qa/reviews')data={data:[],next_page_url:null};
  else if(config.url==='/centres/quote-qa/calendar')data={data:[]};
  else if(config.url==='/bookings/quote'){
    const payload=JSON.parse(config.data);attempts.push(payload);
    if(failNext){failNext=false;throw new Error('Synthetic temporary network failure');}
    data={data:{venue_amount:1000,food_amount:0,service_charge:50,vat_amount:78.75,total_amount:1128.75,bill_breakdown:payload.booking_dates.map(d=>({...d,lines:[{label:'Hall rent (inclusive)',label_bn:'হলভাড়া (প্রযোজ্য করসহ)',amount:1128.75}]}))}};
  }else throw Error('Unmocked endpoint '+config.url);
  return {data,status:200,statusText:'OK',headers:{},config};
};
function Fixture(){const[proof,setProof]=useState('');return <><header className="mx-auto max-w-3xl p-4"><h1>Synthetic expired-draft / retry QA</h1><button className="min-h-11" onClick={()=>setProof(JSON.stringify(attempts.map(a=>({floor:a.centre_floor_id,guests:a.guest_count,dates:a.booking_dates}))))}>Inspect quote requests</button><output className="block break-words" data-no-translate>{proof}</output></header><Routes><Route path="/centres/:slug/book" element={<CentreDetail/>}/></Routes></>;}
createRoot(document.getElementById('root')).render(<MemoryRouter initialEntries={['/centres/quote-qa/book']}><Fixture/></MemoryRouter>);
