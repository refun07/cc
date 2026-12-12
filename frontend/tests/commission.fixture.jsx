import React from 'react';import{createRoot}from'react-dom/client';
import AdminCentres from '../src/pages/admin/AdminCentres';
import api from '../src/services/api';import{useLangStore}from'../src/store/langStore';
import '../src/index.css';
if(!import.meta.env.DEV)throw Error('Development-only fixture');
useLangStore.persist.setOptions({name:'qa:commission-language'});useLangStore.getState().setLang('bn');
let rate=0;
api.defaults.adapter=async config=>{
 let data;
 if(config.url==='/admin/centres')data={data:[{id:90001,name:'Synthetic commission QA',slug:'synthetic',commission_rate:rate,capacity:100,morning_price:1000,evening_price:1000,full_day_price:2000,area:'QA',rating:0,bookings_count:0,status:'active',cover_image:'',centre_type:'community_centre'}]};
 else if(config.url==='/admin/users')data={data:[]};
 else if(config.url==='/admin/centres/90001/commission'){rate=JSON.parse(config.data).commission_rate;data={commission_rate:rate};}
 else throw Error('Unexpected QA request '+config.url);
 return{data,status:200,statusText:'OK',headers:{},config};
};
createRoot(document.getElementById('root')).render(<main className="p-4"><AdminCentres/></main>);
