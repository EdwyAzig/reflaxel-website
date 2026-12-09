import type {ContactFormData} from '@/services/contact';

export const rebitesPlans=[
  {id:'lil-bites',name:'Lil Bites',monthlyCents:3000,setupCents:5000,service:'takeaway',tableOrders:'unavailable'},
  {id:'rebites',name:'ReBites',monthlyCents:5000,setupCents:10000,service:'takeaway-and-dine-in',tableOrders:'planned'},
] as const;
export type RebitesPlanId=typeof rebitesPlans[number]['id']|'undecided';
export interface RebitesTrialValues {company:string;name:string;email:string;phone:string;note:string;privacy:boolean;website:string}
type Context=Pick<ContactFormData,'locale'|'pathname'|'referrer'|'utm_source'|'utm_medium'|'utm_campaign'|'utm_term'|'utm_content'>;

/** A contact request, never a purchase or activation of the planned table flow. */
export function rebitesTrialPayload(values:RebitesTrialValues,planId:RebitesPlanId,context:Context):ContactFormData {
  const plan=rebitesPlans.find(item=>item.id===planId);
  return {...context,company:values.company.trim(),name:values.name.trim(),email:values.email.trim(),phone:values.phone.trim(),privacy:values.privacy,website:values.website,operators:'',service:'software',program:'REBITES',package:plan?.name??'undecided',preferredChannel:'email',source:'rebites-trial',message:[
    'Richiesta di prova REBITES',
    plan?'Piano di interesse: '+plan.name:'Piano da decidere insieme',
    plan?'Canone proposto: '+plan.monthlyCents/100+' €/mese; attivazione una tantum: '+plan.setupCents/100+' €.':undefined,
    plan?.tableOrders==='planned'?'Interesse per gli ordini al tavolo: IN ARRIVO, non ancora disponibili.':undefined,
    values.note.trim(),
  ].filter(Boolean).join('\n\n')};
}
