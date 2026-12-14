import {useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {Eye,EyeOff,LockKeyhole} from 'lucide-react';
import {translate as tr} from '@/i18n/core';
import {BrandMark} from '@/components/marketing/BrandMark';
import {Seo} from '@/components/Seo';
import {company} from '@/data/company';
import './management-access.css';

const endpoint='/api/management/rebites/';
const workspaceEntries = {
 management:{name:'Gestionale studio',path:'/gestionale'},
 creative:{name:'Creative Studio',path:'/studio'},
 ads:{name:'Ads Manager',path:'/ads-manager'},
} as const;
export function ManagementAccess({children,workspace}:{children:ReactNode;workspace:keyof typeof workspaceEntries}){
 const entry=workspaceEntries[workspace];
 const[checking,setChecking]=useState(true),[authenticated,setAuthenticated]=useState(false),[configured,setConfigured]=useState(true),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[visible,setVisible]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const epoch=useRef(0),transitioning=useRef(false);
 useEffect(()=>{
  let mounted=true;
  const check=async()=>{if(transitioning.current)return;const requestEpoch=epoch.current;try{const response=await fetch(endpoint+'session',{credentials:'same-origin',cache:'no-store'});if(!response.ok)throw Error();const data=await response.json();if(mounted&&requestEpoch===epoch.current){setConfigured(data.configured===true);setAuthenticated(data.authenticated===true);setChecking(false);}}catch{if(mounted&&requestEpoch===epoch.current){setAuthenticated(false);setChecking(false);setError(tr('Il server del gestionale non è raggiungibile. Riprova.'));}}};
  const lock=()=>{epoch.current++;setAuthenticated(false);setEmail('');setPassword('');setError('');};
  const logout=async()=>{transitioning.current=true;lock();try{await fetch(endpoint+'logout',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:'{}'});}finally{transitioning.current=false;if(mounted)lock();}};
  const focus=()=>{if(document.visibilityState==='visible')void check();};
  void check();const timer=setInterval(()=>void check(),60000);window.addEventListener('focus',focus);window.addEventListener('reflaxel-management-logout',logout);window.addEventListener('reflaxel-management-lock',lock);
  return()=>{mounted=false;clearInterval(timer);window.removeEventListener('focus',focus);window.removeEventListener('reflaxel-management-logout',logout);window.removeEventListener('reflaxel-management-lock',lock);};
 },[]);
 async function login(e:FormEvent){e.preventDefault();epoch.current++;transitioning.current=true;setBusy(true);setError('');try{const response=await fetch(endpoint+'login',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});const data=await response.json();if(!response.ok||data.authenticated!==true)throw new Error(data.error||tr('Accesso non riuscito. Riprova.'));setPassword('');setAuthenticated(true);}catch(e){setPassword('');setError(tr(e instanceof Error?e.message:'Accesso non riuscito. Riprova.'));}finally{transitioning.current=false;setBusy(false);}}
 if(checking)return <main className="rm-access-screen"><p role="status">{tr('Verifico l’accesso al gestionale…')}</p></main>;
 if(authenticated)return <>{children}</>;
 return (
  <main className="rm-access-screen">
   <Seo title={tr('Accedi al gestionale Reflaxel')} description={tr('Accesso riservato al gestionale dello studio.')} path={entry.path} noIndex/>
   <section className="rm-access-card">
    <Link to="/" aria-label={tr('RE: Flaxel — Home')}><BrandMark/></Link>
    <span className="rm-access-lock"><LockKeyhole size={23} aria-hidden="true"/></span>
    <h1>{tr(entry.name)}</h1>
    <p>{tr('Accedi con il tuo account dello studio.')}</p>
    {error&&<p className="rm-access-error" role="alert">{error}</p>}
    {configured?<form onSubmit={login}>
     <label>{tr('Email del gestionale Reflaxel')}<input type="email" autoComplete="username" required maxLength={150} value={email} disabled={busy} onChange={event=>setEmail(event.target.value)}/></label>
     <label>{tr('Password del gestionale Reflaxel')}<span className="rm-access-password">
      <input type={visible?'text':'password'} autoComplete="current-password" required maxLength={200} disabled={busy} value={password} onChange={event=>setPassword(event.target.value)}/>
      <button type="button" aria-label={visible?tr('Nascondi password'):tr('Mostra password')} onClick={()=>setVisible(value=>!value)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button>
     </span></label>
     <button type="submit" className="rm-access-submit" disabled={busy}>{busy?tr('Accesso in corso…'):tr('Entra nel gestionale')}</button>
    </form>:<p role="alert">{tr('L’accesso del gestionale Reflaxel deve essere configurato.')}</p>}
    <a className="rm-access-back" href={'mailto:'+company.contact.email}>{tr('Assistenza per l’accesso')}</a>
    <Link className="rm-access-back" to="/">{tr('Torna al sito')}</Link>
   </section>
  </main>
 );
}
