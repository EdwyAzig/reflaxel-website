import copy from './guided-copy.json';
import core from './guided-core.json';
import type { StepDefinition, ServiceId, Campaign } from './types';
import type { WorkLanguage } from './language';
export interface SimpleCopy { title:string; goal:string; when?:string; details?:string[]; steps:string[]; fields:{key:string;label:string;hint:string;example:string}[]; checks:string[]; strategies:{id:string;name:string;when:string;steps:string[]}[] }
export function campaignGoal(c:Campaign,language:WorkLanguage){const goals:Record<string,[string,string]>={requests:['Più richieste','More enquiries'],sales:['Più vendite','More sales'],visits:['Più visite','More visits'],awareness:['Farsi conoscere','Get noticed']};return goals[c.objectivePreset||'']?.[language==='en'?1:0]||c.objective;}
export function guidedTask(s:StepDefinition,language:WorkLanguage): SimpleCopy {
  const original=(copy as Record<string,Record<WorkLanguage,SimpleCopy>>)[s.operationId||s.id]?.[language]||(core as Record<string,Record<WorkLanguage,SimpleCopy>>)[s.id]?.[language];
  if(original) return original;
  return {title:s.title,goal:s.goal,steps:s.instructions,details:s.instructions,fields:s.fields.map(f=>({key:f.key,label:f.label,hint:f.help||f.placeholder||'',example:''})),checks:s.checks,strategies:s.strategies||[]};
}
export const platformHelp:Record<ServiceId,{tool:string;name:string;help:string}>= {
  social:{tool:'https://business.facebook.com/',name:'Meta Business Suite',help:'https://www.youtube.com/watch?v=PQjvbXyMhkM'},
  meta:{tool:'https://adsmanager.facebook.com/',name:'Meta Ads Manager',help:'https://www.facebookblueprint.com/student/activity/415305-get-started-with-ads-manager'},
  google:{tool:'https://ads.google.com/',name:'Google Ads',help:'https://support.google.com/google-ads/answer/9510373?hl=en'},
  tiktok:{tool:'https://ads.tiktok.com/',name:'TikTok Ads Manager',help:'https://ads.tiktok.com/resources/help/article/campaign-set-up'},
  seo:{tool:'https://business.google.com/',name:'Google Business Profile',help:'https://support.google.com/business/answer/3039617?hl=en'},
  email:{tool:'https://mailchimp.com/',name:'Mailchimp',help:'https://mailchimp.com/help/create-and-send-regular-email/'}
};
export function taskPicture(s:StepDefinition,service:ServiceId){if(s.id==='brief')return 'goal';if(/budget|costi|prezzo|economics/.test(s.operationId||s.id))return 'budget';if(/pubblico|audience|research|ricerca|segment/.test(s.operationId||s.id))return 'audience';if(s.approval||s.id==='report')return 'complete';return service;}
