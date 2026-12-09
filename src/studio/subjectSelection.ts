import type { PixelImage } from './imageProcessing';
import { grabCutMask } from './grabcut';
const chroma=(data:Uint8ClampedArray,i:number)=>{const r=data[i],g=data[i+1],b=data[i+2];return [.299*r+.587*g+.114*b,-.168736*r-.331264*g+.5*b,.5*r-.418688*g-.081312*b];};
export function cleanMask(mask:Uint8ClampedArray,width:number,height:number,guidance=new Uint8Array(mask.length),point?:{x:number;y:number}):Uint8ClampedArray{
  const labels=new Int32Array(mask.length),queue=new Int32Array(mask.length),sizes=[0];let count=0;
  for(let start=0;start<mask.length;start++)if(mask[start]>=128&&!labels[start]){count++;let read=0,write=1;queue[0]=start;labels[start]=count;while(read<write){const p=queue[read++],x=p%width;for(const n of[x>0?p-1:-1,x<width-1?p+1:-1,p>=width?p-width:-1,p<width*(height-1)?p+width:-1])if(n>=0&&!labels[n]&&mask[n]>=128){labels[n]=count;queue[write++]=n;}}sizes[count]=write;}
  if(!count)return mask.slice();const keep=new Set<number>();for(let p=0;p<guidance.length;p++)if(guidance[p]===1&&labels[p])keep.add(labels[p]);
  if(point){const label=labels[Math.max(0,Math.min(height-1,Math.round(point.y)))*width+Math.max(0,Math.min(width-1,Math.round(point.x)))];if(label)keep.add(label);}
  if(!keep.size){let biggest=1;for(let i=2;i<sizes.length;i++)if(sizes[i]>sizes[biggest])biggest=i;keep.add(biggest);}
  const out=mask.slice();for(let p=0;p<out.length;p++)if(labels[p]&&!keep.has(labels[p]))out[p]=0;else if(!labels[p]&&mask[p]>0){const x=p%width;if(![x>0?p-1:-1,x<width-1?p+1:-1,p>=width?p-width:-1,p<width*(height-1)?p+width:-1].some(n=>n>=0&&keep.has(labels[n])))out[p]=0;}
  // Fill only tiny enclosed pinholes, never open areas or a manually removed region.
  const seen=new Uint8Array(mask.length),holeLimit=Math.max(12,Math.round(mask.length*.00006));
  for(let start=0;start<out.length;start++)if(!out[start]&&!seen[start]){let read=0,write=1,edge=false,protectedHole=false;queue[0]=start;seen[start]=1;while(read<write){const p=queue[read++],x=p%width,y=Math.floor(p/width);if(x===0||x===width-1||y===0||y===height-1)edge=true;if(guidance[p]===2)protectedHole=true;for(const n of[x>0?p-1:-1,x<width-1?p+1:-1,p>=width?p-width:-1,p<width*(height-1)?p+width:-1])if(n>=0&&!seen[n]&&!out[n]){seen[n]=1;queue[write++]=n;}}if(!edge&&!protectedHole&&write<=holeLimit)for(let i=0;i<write;i++)out[queue[i]]=255;}
  for(let p=0;p<out.length;p++)if(guidance[p]===2)out[p]=0;return out;
}
/** One positive click supplies the missing subject intent; GrabCut learns the photographic boundary. */
export function selectSubject(cv:any,image:PixelImage,x:number,y:number,guidance:Uint8Array):Uint8ClampedArray{
  const {width:w,height:h,data}=image,n=w*h,sx=Math.max(0,Math.min(w-1,Math.round(x))),sy=Math.max(0,Math.min(h-1,Math.round(y))),seed=sy*w+sx;
  if(!data[seed*4+3])throw new Error('Clicca su una parte visibile del prodotto.');
  const samples:number[][]=[];for(let py=Math.max(0,sy-3);py<=Math.min(h-1,sy+3);py++)for(let px=Math.max(0,sx-3);px<=Math.min(w-1,sx+3);px++)samples.push(chroma(data,(py*w+px)*4));
  const target=[0,1,2].map(c=>samples.map(v=>v[c]).sort((a,b)=>a-b)[Math.floor(samples.length/2)]);
  const visited=new Uint8Array(n),initial=new Uint8ClampedArray(n),queue=new Int32Array(n);let read=0,write=1,minX=sx,maxX=sx,minY=sy,maxY=sy;queue[0]=seed;visited[seed]=1;let foreground=0;
  const chromaLimit=Math.max(28,Math.hypot(target[1],target[2])*1.25);
  while(read<write){const p=queue[read++],c=chroma(data,p*4);if(!data[p*4+3]||guidance[p]===2||Math.hypot(c[1],c[2])>chromaLimit||((c[1]-target[1])**2+(c[2]-target[2])**2)+(c[0]-target[0])**2*.025>36**2)continue;initial[p]=255;foreground++;const px=p%w,py=Math.floor(p/w);minX=Math.min(minX,px);maxX=Math.max(maxX,px);minY=Math.min(minY,py);maxY=Math.max(maxY,py);for(const q of[px>0?p-1:-1,px<w-1?p+1:-1,p>=w?p-w:-1,p<w*(h-1)?p+w:-1])if(q>=0&&!visited[q]){visited[q]=1;queue[write++]=q;}}
  if(foreground<12||foreground>n*.88)throw new Error('Il prodotto si confonde con il fondale: usa il rettangolo e alcuni tratti Conserva/Rimuovi.');
  const marks=guidance.slice(),margin=Math.max(6,Math.round(Math.max(w,h)*.035)),radius=Math.max(3,Math.round(Math.min(w,h)*.008));
  for(let p=0;p<n;p++){const px=p%w,py=Math.floor(p/w);if((px<minX-margin||px>maxX+margin||py<minY-margin||py>maxY+margin)&&marks[p]!==1)marks[p]=2;if((px-sx)**2+(py-sy)**2<=radius**2&&data[p*4+3])marks[p]=1;}
  const rect={x:Math.max(1,minX-margin),y:Math.max(1,minY-margin),width:Math.min(w-2,maxX-minX+2*margin),height:Math.min(h-2,maxY-minY+2*margin)};
  const mask=grabCutMask(cv,image,rect,initial,marks,true);
  return cleanMask(mask,w,h,marks,{x:sx,y:sy});
}
