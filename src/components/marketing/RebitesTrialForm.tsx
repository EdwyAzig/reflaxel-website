import {useEffect,useRef,useState,type FormEvent} from 'react';
import {CheckCircle2,Mail,MessageCircle,Send,Store} from 'lucide-react';
import {company} from '@/data/company';
import {getLocale,localizeHref,translate as tr} from '@/i18n/core';
import {submitContact} from '@/services/contact';
import { BusinessDetailsFields } from '@/components/forms/BusinessDetailsFields';
import { EmailInput, PhoneInput } from '@/components/forms/ContactInputs';
import { emptyBusiness, fillBusinessBlanks } from '@/services/businessDetails';
import { isValidPhone } from '@/services/contactInput';
import {rebitesPlans,rebitesTrialPayload,type RebitesPlanId,type RebitesTrialValues} from '@/data/rebitesOffer';

const empty:RebitesTrialValues & typeof emptyBusiness={...emptyBusiness,company:'',name:'',email:'',phone:'',note:'',privacy:false,website:''};
export function RebitesTrialForm({plan,onPlan}:{plan:RebitesPlanId;onPlan:(plan:RebitesPlanId)=>void}){
  const [values,setValues]=useState({...empty}),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [result,setResult]=useState<'local'|'sent'|null>(null);
  const resultRef=useRef<HTMLDivElement>(null);
  const submitting=useRef(false);
  const whatsappUrl='https://wa.me/39'+company.contact.phone+'?text='+encodeURIComponent(tr('Ciao, vorrei provare REBITES nel mio locale.'));
  useEffect(()=>{if(result)resultRef.current?.focus();},[result]);
  function field<K extends keyof RebitesTrialValues>(key:K,value:RebitesTrialValues[K]){setValues(previous=>({...previous,[key]:value}));setError('');}
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(submitting.current)return;
    if(!(values.company.trim()||values.legalName.trim())||!values.name.trim()){
      setError(tr('Inserisci il nome del locale e il tuo nome.'));
      return;
    }
    if (!isValidPhone(values.phone)) {
      setError(tr('Controlla il numero, incluso il prefisso internazionale.'));
      event.currentTarget.querySelector<HTMLInputElement>('#rb-trial-phone')?.focus();
      return;
    }
    submitting.current=true;
    setBusy(true);setError('');
    try{
      const params=new URLSearchParams(location.search);
      const delivery=await submitContact(rebitesTrialPayload(values,plan,{locale:getLocale(),pathname:location.pathname,referrer:document.referrer,utm_source:params.get('utm_source')??undefined,utm_medium:params.get('utm_medium')??undefined,utm_campaign:params.get('utm_campaign')??undefined,utm_term:params.get('utm_term')??undefined,utm_content:params.get('utm_content')??undefined}));
      setResult(delivery.mode);
    }catch(cause){setError(tr(cause instanceof Error?cause.message:'Invio non riuscito. Riprova tra poco.'));}
    finally{submitting.current=false;setBusy(false);}
  }
  return <section className="rb-trial rb-wrap" id="prova-locale" aria-labelledby="rb-trial-title">
    <div className="rb-trial-copy"><span className="rb-eyebrow">{tr('PORTA REBITES NEL TUO LOCALE')}</span><h2 id="rb-trial-title">{tr('Facciamolo sul tuo menù.')}</h2><p>{tr('Dicci chi sei e dove lavori. Ti contattiamo per preparare una prova adatta al tuo locale.')}</p><div className="rb-trial-promise"><Store size={22}/><span>{tr('Partiamo dagli ordini d’asporto. Gli ordini al tavolo sono in arrivo.')}</span></div><small>{tr('È una richiesta di contatto, senza acquisto né addebiti.')}</small></div>
    <div className="rb-trial-panel">
    {result?<div ref={resultRef} className="rb-trial-result" role="status" tabIndex={-1}><CheckCircle2 size={32}/><h3>{tr(result==='sent'?'Richiesta inviata.':'Richiesta salvata in anteprima.')}</h3><p>{tr(result==='sent'?'Ti contattiamo per parlare del tuo locale.':'Nessun messaggio inviato: questa richiesta è salvata soltanto su questo dispositivo.')}</p><button className="rb-button rb-secondary" type="button" onClick={()=>{setResult(null);setValues({...empty});}}>{tr('Nuova richiesta')}</button></div>:<form className="rb-trial-form" onSubmit={submit} aria-busy={busy}>
      {import.meta.env.DEV&&<p className="rb-trial-preview">{tr('Anteprima locale: la richiesta non viene inviata online.')}</p>}
      <fieldset disabled={busy}><legend>{tr('Quale piano ti interessa?')}</legend><div className="rb-trial-plans">{[...rebitesPlans,{id:'undecided' as const,name:tr('Da decidere')}].map(item=><label key={item.id}><input type="radio" name="rebites-plan" value={item.id} checked={plan===item.id} onChange={()=>onPlan(item.id)}/><span>{item.name}{item.id==='rebites'&&<small>{tr('Sala in arrivo')}</small>}</span></label>)}</div>
      <div className="rb-trial-fields"><label><span>{tr('Nome del locale')}</span><input name="company" autoComplete="organization" required={!values.legalName.trim()} maxLength={160} placeholder={values.legalName} value={values.company} onChange={event=>field('company',event.target.value)}/></label><label><span>{tr('Il tuo nome')}</span><input name="name" autoComplete="name" required maxLength={100} value={values.name} onChange={event=>field('name',event.target.value)}/></label><div className="smart-contact-field"><label htmlFor="rb-trial-email">{tr('Email')}</label><EmailInput id="rb-trial-email" name="email" required value={values.email} onValue={email => field('email', email)}/></div><label><span>{tr('Telefono (facoltativo)')}</span><PhoneInput id="rb-trial-phone" name="phone" value={values.phone} onValue={phone => field('phone', phone)}/></label></div>
      <BusinessDetailsFields value={values}
        onChange={business => setValues(previous => ({...previous, ...business}))}
        onFound={business => setValues(previous => ({...previous, ...fillBusinessBlanks(previous, business)}))}/>
      <details className="rb-trial-note"><summary>{tr('Aggiungi una nota (facoltativo)')}</summary><label className="sr-only" htmlFor="rb-trial-message">{tr('Il tuo messaggio')}</label><textarea id="rb-trial-message" name="message" rows={3} maxLength={1200} value={values.note} onChange={event=>field('note',event.target.value)}/></details>
      <div hidden aria-hidden="true"><label>{tr('Sito web')}<input name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={event=>field('website',event.target.value)}/></label></div>
      <label className="rb-trial-privacy"><input type="checkbox" name="privacy" required checked={values.privacy} onChange={event=>field('privacy',event.target.checked)}/><span>{tr('Ho letto l’informativa sulla privacy.')} <a href={localizeHref('/privacy')} target="_blank" rel="noopener noreferrer">{tr('Leggi la privacy')}</a></span></label>
      {error&&<p className="rb-form-error" role="alert">{error}</p>}
      <button type="submit" className="rb-button rb-primary rb-trial-submit" disabled={busy}>{busy?<Mail size={18}/>:<Send size={18}/>} {tr(busy?'Invio in corso…':'Voglio provarlo nel mio locale')}</button>
      </fieldset>
    </form>}
    <a className="rb-trial-whatsapp" href={whatsappUrl} target="_blank" rel="noopener noreferrer"><MessageCircle size={19} aria-hidden="true"/>{tr('Scrivici su WhatsApp')}</a>
    </div>
  </section>;
}
