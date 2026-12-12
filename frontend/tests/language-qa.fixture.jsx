import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import LanguageSwitcher from '../src/components/LanguageSwitcher';
import AdminUsers from '../src/pages/admin/AdminUsers';
import AdminSettlements from '../src/pages/admin/AdminSettlements';
import AdminCalendar from '../src/pages/admin/AdminCalendar';
import OwnerHRM from '../src/pages/owner/OwnerHRM';
import OwnerInventory from '../src/pages/owner/OwnerInventory';
import NidProfile from '../src/components/NidProfile';
import WasteRequests from '../src/components/WasteRequests';
import Toaster from '../src/components/Toaster';
import ConfirmDialog from '../src/components/ConfirmDialog';
import api from '../src/services/api';
import { useAuthStore } from '../src/store/authStore';
import { useLangStore, useT } from '../src/store/langStore';
import { applyAutoTranslate } from '../src/i18n/autoTranslate';
import { PHRASES_BN } from '../src/i18n/phrases';
import '../src/index.css';

if (!import.meta.env.DEV) throw new Error('Development-only language QA');
useAuthStore.setState({ user: { id: 999, name: 'Synthetic QA', role: 'admin', phone: '01000000000' }, token: null });
const centre={id:1,name:'Synthetic Hall',slug:'synthetic-hall',working_area:'QA Area',capacity:500};
api.defaults.adapter=async(config)=>{
  let data={data:[]};
  if(config.url==='/admin/centres')data={data:[centre]};
  else if(config.url==='/admin/settlements')data={data:[],summary:{},centre_cash:{net_collected:400,fees_tax_to_reconcile:48}};
  else if(config.url==='/owner/inventory-system')data={products:[],suppliers:[],purchase_orders:[],lots:[],stock_counts:[],purchase_returns:[],damages:[],summary:{}};
  else if(config.url==='/owner/inventory-taxonomy')data={categories:[],brands:[]};
  else if(config.url==='/owner/hr-settings')data={data:{},global:{}};
  else if(config.url==='/owner/payroll')data={data:[],summary:{}};
  else if(config.url==='/waste-requests')data={data:{requests:{data:[],last_page:1},counts:{requested:0,assigned:0,completed:0},partners:[],centres:[centre]}};
  else if(config.url.includes('identity'))data={data:null};
  return {data,status:200,statusText:'OK',headers:{},config};
};
const screens={'NID':NidProfile,'Users':AdminUsers,'Settlements':AdminSettlements,'Calendar':AdminCalendar,'HRM':OwnerHRM,'Inventory':OwnerInventory,'Waste':WasteRequests};
const tick=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
async function engineChecks(){
  const results=[];
  const check=(label,ok)=>{results.push({label,passed:!!ok});if(!ok)throw new Error(label);};
  const root=document.createElement('section');
  root.innerHTML='<p data-case="label">Cash at centre</p><input placeholder="Search products…" aria-label="Name" value="Search products…"><textarea placeholder="Your comments (optional)">Cash</textarea><div data-no-translate><span>Cash</span><input title="Name"></div><div translate="no">Morning</div><div contenteditable="true"><span>Cash</span></div>';
  document.body.append(root);
  try{
    applyAutoTranslate('bn');await tick();
    check('Initial label',root.querySelector('p').textContent==='কেন্দ্রে নগদ পরিশোধ');
    check('Input placeholder',root.querySelector('input').placeholder==='পণ্য খুঁজুন…');
    check('Input value unchanged',root.querySelector('input').value==='Search products…');
    check('Textarea placeholder',root.querySelector('textarea').placeholder===PHRASES_BN['Your comments (optional)']);
    check('Textarea value unchanged',root.querySelector('textarea').value==='Cash');
    check('Protected content',root.querySelector('[data-no-translate] span').textContent==='Cash');
    check('Native translate=no',root.querySelector('[translate=no]').textContent==='Morning');
    check('Rich editor preserved',root.querySelector('[contenteditable] span').textContent==='Cash');
    root.querySelector('[data-no-translate] input').title='Cash';await tick();
    check('Protected attribute mutation',root.querySelector('[data-no-translate] input').title==='Cash');
    root.querySelector('p').firstChild.nodeValue='Cash';await tick();
    check('Async text mutation',root.querySelector('p').textContent==='নগদ');
    const late=document.createElement('button');late.textContent='Save NID profile';root.append(late);await tick();
    check('Lazy dialog insertion',late.textContent===PHRASES_BN['Save NID profile']);
    root.querySelector('input').placeholder='Search staff…';await tick();
    check('Async placeholder mutation',root.querySelector('input').placeholder===PHRASES_BN['Search staff…']);
    for(let i=0;i<3;i++){
      applyAutoTranslate('en');await tick();
      check('English restoration '+i,root.querySelector('p').textContent==='Cash'&&late.textContent==='Save NID profile'&&root.querySelector('input').placeholder==='Search staff…');
      applyAutoTranslate('bn');await tick();
      check('Bangla restoration '+i,root.querySelector('p').textContent==='নগদ');
    }
  }catch(error){results.push({error:error.message,passed:false});}
  finally{root.remove();applyAutoTranslate(useLangStore.getState().lang);}
  return results;
}
export default function Fixture(){
  const {lang}=useT();const [screen,setScreen]=useState('Users');const [results,setResults]=useState(null);
  useEffect(()=>{document.documentElement.lang=lang;applyAutoTranslate(lang);},[lang]);
  const Component=screens[screen];
  return <MemoryRouter><main className="mx-auto max-w-7xl space-y-5 p-4"><header className="flex flex-wrap items-center gap-3"><span data-no-translate>Language QA</span><LanguageSwitcher/><button data-no-translate className="border p-2" onClick={async()=>setResults(await engineChecks())}>Run engine checks</button><nav data-no-translate className="flex flex-wrap gap-2">{Object.keys(screens).map(key=><button className="border p-2" key={key} onClick={()=>{useAuthStore.setState({user:{id:999,name:'Synthetic QA',role:key==='Waste'?'caretaker':'admin'}});setScreen(key);}}>{key}</button>)}</nav></header>{results&&<output data-no-translate data-testid="engine-results">{JSON.stringify(results)}</output>}<div key={screen}><Component/></div></main><Toaster/><ConfirmDialog/></MemoryRouter>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
