import type {Asset} from './types';
/** Follow non-destructive derivatives inside the already scoped client library. */
export function originalImageAsset(assets:Asset[],src:string):Asset|undefined{
  let current=assets.find(a=>a.src===src);const seen=new Set<string>();
  while(current?.originalId&&!seen.has(current.id)){seen.add(current.id);const parent=assets.find(a=>a.id===current!.originalId&&(a.brandId===current!.brandId||a.scope==='global'));if(!parent||seen.has(parent.id))break;current=parent;}
  return current;
}
export const originalImageSource=(assets:Asset[],src:string)=>originalImageAsset(assets,src)?.src??src;
