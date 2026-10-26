import { useEffect, useState } from 'react';
import { loadWorkspace, watchWorkspace } from './storage';
import { promoCount } from './engine';
import { websitePromotion } from '@/data/websiteOffers';
export function useLocalPromotion(){
 const [confirmed,setConfirmed]=useState<number>(websitePromotion.confirmedClients);
 useEffect(()=>{if(!import.meta.env.DEV)return;let alive=true;const refresh=()=>loadWorkspace().then(d=>{if(alive)setConfirmed(promoCount(d));}).catch(()=>{});refresh();const stop=watchWorkspace(refresh);return()=>{alive=false;stop();};},[]);
 return confirmed;
}
