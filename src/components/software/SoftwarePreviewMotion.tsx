// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { motion, useInView, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export function SoftwarePreviewMotion({children,motionEnabled}:{children:ReactNode;motionEnabled:boolean}){
 const scene=useRef<HTMLDivElement>(null);
 const inView=useInView(scene,{amount:.15});
 const reduced=useReducedMotion();
 const [finePointer,setFinePointer]=useState(false);
 const [visible,setVisible]=useState(()=>typeof document==='undefined'||!document.hidden);
 const [engaged,setEngaged]=useState(false);
 const [focused,setFocused]=useState(false);
 const pointerX=useMotionValue(0),pointerY=useMotionValue(0);
 const rotateX=useSpring(pointerX,{stiffness:105,damping:23,mass:.8});
 const rotateY=useSpring(pointerY,{stiffness:105,damping:23,mass:.8});
 const lightX=useTransform(rotateY,[-5,5],[18,82]);
 const lightY=useTransform(rotateX,[-3.5,3.5],[82,18]);
 const reflection=useTransform([lightX,lightY],([x,y])=>'radial-gradient(ellipse at '+x+tr("% ")+y+'%, rgba(255,255,255,.12), transparent 65%)');
 const enabled=motionEnabled&&!reduced&&inView&&visible;
 const reset=()=>{pointerX.set(0);pointerY.set(0);setEngaged(false);};
 useEffect(()=>{
  const query=window.matchMedia('(hover: hover) and (pointer: fine)');
  const update=()=>setFinePointer(query.matches);
  update();query.addEventListener('change',update);
  const visibility=()=>setVisible(!document.hidden);
  document.addEventListener('visibilitychange',visibility);
  return()=>{query.removeEventListener('change',update);document.removeEventListener('visibilitychange',visibility);};
 },[]);
 useEffect(()=>{if(!enabled||!finePointer||focused){pointerX.set(0);pointerY.set(0);setEngaged(false);}},[enabled,finePointer,focused,pointerX,pointerY]);
 const move=(event:PointerEvent<HTMLDivElement>)=>{
  if(!enabled||!finePointer||focused||event.pointerType!=='mouse')return;
  const rect=event.currentTarget.getBoundingClientRect();
  const x=Math.max(-1,Math.min(1,(event.clientX-rect.left)/rect.width*2-1));
  const y=Math.max(-1,Math.min(1,(event.clientY-rect.top)/rect.height*2-1));
  pointerX.set(-y*3.5);pointerY.set(x*5);setEngaged(true);
 };
 return <div ref={scene} className={'sx-workspace-scene '+(enabled?'is-moving ':'')+(engaged?'is-engaged ':'')+(focused?'is-focused':'')} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset} onFocusCapture={()=>{setFocused(true);reset();}} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setFocused(false);}}>
  <div className="sx-workspace-float"><motion.div className="sx-workspace-tilt" style={enabled&&!focused?{rotateX,rotateY,transformPerspective:1600}:{}}>
   {children}
   <motion.div className="sx-workspace-reflection" aria-hidden="true" style={{background:reflection}}/>
  </motion.div></div>
 </div>;
}
