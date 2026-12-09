import { ActiveSelection, Canvas, Ellipse, FabricImage, Gradient, Group, Polygon, Rect, Shadow, StaticCanvas, Textbox, util, cache } from 'fabric';
import type { Brand, Layer, Project } from './types';
import { formats } from './types';
import { ensureFonts } from './fonts';
import { starPoints, syncContent } from './editing';
export { ActiveSelection, Canvas, Group, StaticCanvas };
const rgba=(hex:string,alpha:number)=>`rgba(${[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',')},${alpha})`;
/** Keep the user's paragraph frame fixed while typing. Long URLs can wrap without widening it. */
class StudioTextbox extends Textbox {
  declare studioFrameHeight?: number;
  override initDimensions(){
    const width=this.width;this.splitByGrapheme=false;super.initDimensions();
    if(this.initialized&&this.width>width+.001){this.width=width;this.splitByGrapheme=true;super.initDimensions();this.width=width;this.dynamicMinWidth=Math.min(this.dynamicMinWidth,width);}
    if(this.studioFrameHeight!==undefined)this.height=this.studioFrameHeight;
  }
}
/** Draw the complete high-resolution frame into logical document units. */
class StudioImage extends FabricImage {
 override _renderFill(ctx:CanvasRenderingContext2D){const el=this.getElement() as HTMLCanvasElement;ctx.drawImage(el,0,0,el.width,el.height,-this.width/2,-this.height/2,this.width,this.height);}
}
export type StudioObject = (Textbox | FabricImage | Rect | Ellipse | Group | Polygon) & { studioLayerId?: string; studioGroupId?: string };

export async function objectForLayer(l: Layer, p: Project,pixelRatio=1): Promise<StudioObject> {
  const options = { left: l.x+l.width/2, top:l.y+l.height/2, originX:'center' as const, originY:'center' as const, width:l.width,height:l.height, angle:l.rotation,scaleX:l.scaleX??1,scaleY:l.scaleY??1,skewX:l.skewX??0,skewY:l.skewY??0,flipX:l.flipX??false,flipY:l.flipY??false,opacity:l.opacity,visible:!l.hidden,selectable:!l.locked,evented:!l.locked,fill:l.fill,stroke:l.stroke,strokeWidth:l.strokeWidth??0,cornerColor:'#c7b6fc',borderColor:'#b2a0f2',cornerSize:9,transparentCorners:false,lockScalingFlip:true,objectCaching:false };
  let object: StudioObject;
  if(l.type==='text') {
    const box=new StudioTextbox(l.text??'',{...options,fontSize:l.fontSize??28,fontWeight:l.fontWeight??400,fontFamily:l.fontFamily??'sans-serif',fontStyle:l.fontStyle??'normal',textAlign:l.textAlign??'left',lineHeight:l.lineHeight??1.12,charSpacing:l.charSpacing??0,underline:l.underline??false,linethrough:l.linethrough??false,splitByGrapheme:false,padding:0});
    box.editable=!l.locked;box.studioFrameHeight=l.height;box.set({height:l.height});object=box;
    object.clipPath=new Rect({left:-l.width/2,top:-l.height/2,width:l.width,height:l.height,originX:'left',originY:'top',strokeWidth:0});
  } else if(l.type==='rect'||l.type==='line') object=new Rect({...options,rx:l.type==='line'?0:l.radius??0,ry:l.type==='line'?0:l.radius??0});
  else if(l.type==='triangle'||l.type==='star')object=new Polygon(l.type==='triangle'?[{x:0,y:l.height},{x:l.width/2,y:0},{x:l.width,y:l.height}]:starPoints(l.width,l.height),options);
  else if(l.type==='ellipse') object=new Ellipse({...options,rx:l.width/2,ry:l.height/2,...(l.role==='halo'?{fill:new Gradient({type:'radial',coords:{x1:l.width/2,y1:l.height/2,r1:0,x2:l.width/2,y2:l.height/2,r2:l.width/2},colorStops:[{offset:0,color:rgba(l.fill,.85)},{offset:1,color:rgba(l.fill,0)}]})}:{})});
  else {
    const photo=new Image(); photo.src=l.src??''; await photo.decode();
    const ratio=Math.max(.01,Math.min(pixelRatio,4096/Math.max(l.width,l.height))),frame=document.createElement('canvas');frame.width=Math.max(1,Math.round(l.width*ratio));frame.height=Math.max(1,Math.round(l.height*ratio));
    const ctx=frame.getContext('2d')!;ctx.scale(ratio,ratio);if(l.clipShape==='ellipse'){ctx.beginPath();ctx.ellipse(l.width/2,l.height/2,l.width/2,l.height/2,0,0,Math.PI*2);ctx.clip();}else if(l.radius){ctx.beginPath();ctx.roundRect(0,0,l.width,l.height,l.radius);ctx.clip();}
    ctx.filter=`brightness(${l.brightness??1}) contrast(${l.contrast??1}) saturate(${l.saturation??1})`;
    const crop=l.crop??{x:0,y:0,width:1,height:1},sw=photo.width*crop.width,sh=photo.height*crop.height,scale=l.fit==='contain'?Math.min(l.width/sw,l.height/sh):Math.max(l.width/sw,l.height/sh);
    ctx.drawImage(photo,photo.width*crop.x,photo.height*crop.y,sw,sh,(l.width-sw*scale)/2,(l.height-sh*scale)/2,sw*scale,sh*scale);
    object=new StudioImage(frame,options);
  }
  if(l.shadow){const hex=l.shadowColor??(p.card==='neon'?p.accent:'#171820'); object.shadow=new Shadow({color:`rgba(${[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(',')},${l.shadowOpacity??.32})`,blur:l.shadowBlur??18,offsetY:p.card==='neon'?0:18});}
  object.studioLayerId=l.id;return object;
}
export async function populateScene(canvas: StaticCanvas,p:Project,brand?:Brand,shouldApply:()=>boolean=()=>true,pixelRatio=typeof devicePixelRatio==='number'?Math.min(2,devicePixelRatio):1) {
  await ensureFonts(p,brand);cache.clearFontCache();
  const objects=await Promise.all(p.layers.map(l=>objectForLayer(l,p,pixelRatio)));
  if(!shouldApply())return [];
  canvas.clear();canvas.backgroundColor=p.background;
  const grouped=new Set<string>();
  for(let i=0;i<p.layers.length;i++){
    const l=p.layers[i];if(l.groupId){if(grouped.has(l.groupId))continue;grouped.add(l.groupId);const members=objects.filter((_,j)=>p.layers[j].groupId===l.groupId);const locked=p.layers.some(v=>v.groupId===l.groupId&&v.locked);const g=new Group(members,{subTargetCheck:false,interactive:false,selectable:!locked,evented:!locked,cornerColor:'#c7b6fc',transparentCorners:false,lockScalingFlip:true,objectCaching:false}) as StudioObject;g.studioGroupId=l.groupId;canvas.add(g);}else canvas.add(objects[i]);
  }
  canvas.requestRenderAll();return objects;
}
export function sceneObjects(canvas:StaticCanvas):StudioObject[]{const result:StudioObject[]=[];const walk=(o:StudioObject)=>{if(o.studioLayerId)result.push(o);else if(o instanceof Group)for(const c of o.getObjects())walk(c as StudioObject);};for(const o of canvas.getObjects())walk(o as StudioObject);return result;}
export function objectIds(o:StudioObject|undefined):string[]{if(!o)return[];if(o.studioLayerId)return[o.studioLayerId];if(o instanceof Group)return o.getObjects().flatMap(c=>objectIds(c as StudioObject));return[];}
export function projectFromScene(canvas:Canvas,p:Project):Project {
  const map=new Map(sceneObjects(canvas).map(o=>[o.studioLayerId,o]));
  const layers=p.layers.map(l=>{const o=map.get(l.id);if(!o||l.locked)return l;const m=util.qrDecompose(o.calcTransformMatrix());const width=o.width,height=o.height;
    return {...l,x:m.translateX-width/2,y:m.translateY-height/2,width,height,rotation:m.angle,scaleX:Math.abs(m.scaleX),scaleY:Math.abs(m.scaleY),flipX:m.scaleX<0,flipY:m.scaleY<0,skewX:m.skewX,skewY:0,...(o instanceof Textbox?{text:o.text,fontSize:o.fontSize,fontFamily:o.fontFamily,fontWeight:Number(o.fontWeight)||400,fontStyle:o.fontStyle==='italic'?'italic' as const:'normal' as const,textAlign:o.textAlign as Layer['textAlign'],lineHeight:o.lineHeight,charSpacing:o.charSpacing,underline:o.underline,linethrough:o.linethrough}:{})};
  });return syncContent(p,layers);
}
export async function renderProjectBlob(p:Project,type:'png'|'jpeg',transparent:boolean,brand?:Brand,options:{scale?:number;quality?:number}={}):Promise<Blob>{
  const {width,height}=formats[p.format],scale=Math.max(.1,Math.min(3,options.scale??1)),element=document.createElement('canvas');const stage=new StaticCanvas(element,{width:Math.round(width*scale),height:Math.round(height*scale),enableRetinaScaling:false,renderOnAddRemove:false});stage.setZoom(scale);
  try{await populateScene(stage,p,brand,()=>true,Math.max(1,scale));if(transparent&&type==='png')stage.backgroundColor='';stage.renderAll();return await new Promise<Blob>((resolve,reject)=>element.toBlob(b=>b?resolve(b):reject(new Error('Esportazione non riuscita.')),'image/'+type,options.quality??.95));}finally{await stage.dispose();}
}
