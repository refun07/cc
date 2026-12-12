import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import CaretakerDashboard from '../src/pages/CaretakerDashboard';
import api from '../src/services/api';
import { useAuthStore } from '../src/store/authStore';
import { useLangStore } from '../src/store/langStore';
import '../src/index.css';

if (!import.meta.env.DEV) throw new Error('Development-only QA fixture');
useAuthStore.setState({user:{id:999999,role:'caretaker',name:'Synthetic caretaker'},token:null,original:null});
useLangStore.getState().setLang('en');
const today = '2026-11-07';
const centre = {id:999999,name:'Synthetic QA Centre',slug:'synthetic-refresh',area:'QA Area',working_area:'QA Zone',capacity:10,status:'active'};
let report = null;
const booking = () => ({booking_no:'QA-REFRESH-ONLY',centre:centre.name,centre_name:centre.name,customer_name:'Synthetic guest',customer_phone:'01800000000',event_date:today,last_event_date:today,session_type:'full_day',status:report?'completed':'confirmed',report});
api.defaults.adapter = async (config) => {
  let data;
  if(config.url==='/caretaker/overview') data={data:{today,centre,centres:[centre],today_bookings:[booking()],pending_reports:report?[]:[booking()],reported:report?[booking()]:[]}};
  else if(config.url==='/coordinator/overview') data={data:{today,centres:[centre],permissions:['centres.view','bookings.view'],today_bookings:[booking()],bookings:{data:[booking()],next_page_url:null}}};
  else if(config.url==='/caretaker/bookings/QA-REFRESH-ONLY/report') {report={outcome:'completed',notes:'Synthetic report'};data={data:report};}
  else if(config.url==='/waste-requests') data={data:{centres:[centre],counts:{requested:0,assigned:0,completed:0},requests:{data:[],last_page:1}}};
  else if(config.url==='/notifications') data={data:[],unread:0};
  else throw new Error('Unmocked QA endpoint: '+config.url);
  return {data,status:200,statusText:'OK',headers:{},config};
};
createRoot(document.getElementById('root')).render(<BrowserRouter><CaretakerDashboard /></BrowserRouter>);
