import {useEffect,useRef,useState,type FocusEvent,type PointerEvent,type ReactNode} from 'react';
import {motion,useInView,useMotionValue,useSpring} from 'framer-motion';
import {Pause,Play} from 'lucide-react';
import {useReducedMotion} from '@/hooks/useReducedMotion';
import {translate as tr} from '@/i18n/core';

export function useRebitesRotation(count:number,delay:number,paused:boolean){
  const ref=useRef<HTMLDivElement>(null);
  const inView=useInView(ref,{amount:.18});
  const reduced=useReducedMotion();
  const [active,setActive]=useState(0),[revision,setRevision]=useState(0);
  const [hovered,setHovered]=useState(false),[focused,setFocused]=useState(false);
  const [visible,setVisible]=useState(()=>typeof document==='undefined'||!document.hidden);
  useEffect(()=>{
    const change=()=>setVisible(!document.hidden);
    document.addEventListener('visibilitychange',change);
    return()=>document.removeEventListener('visibilitychange',change);
  },[]);
  const running=inView&&visible&&!paused&&!reduced&&!hovered&&!focused;
  useEffect(()=>{
    if(!running)return;
    const timer=window.setTimeout(()=>setActive(value=>(value+1)%count),delay);
    return()=>window.clearTimeout(timer);
  },[active,count,delay,revision,running]);
  const select=(index:number)=>{setActive(index);setRevision(value=>value+1);};
  return {ref,active,select,running,revision,interaction:{
    onPointerEnter:(event:PointerEvent<HTMLDivElement>)=>{if(event.pointerType==='mouse')setHovered(!(event.target as Element).closest('.rb-motion-toggle'));},
    onPointerMove:(event:PointerEvent<HTMLDivElement>)=>{if(event.pointerType==='mouse')setHovered(!(event.target as Element).closest('.rb-motion-toggle'));},
    onPointerLeave:()=>setHovered(false),
    onPointerCancel:()=>setHovered(false),
    onFocusCapture:(event:FocusEvent<HTMLDivElement>)=>setFocused(!(event.target as Element).closest('.rb-motion-toggle')),
    onBlurCapture:(event:FocusEvent<HTMLDivElement>)=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setFocused(false);},
  }};
}

export function RebitesDepth({children,enabled,className=''}:{children:ReactNode;enabled:boolean;className?:string}){
  const ref=useRef<HTMLDivElement>(null),inView=useInView(ref,{amount:.12});
  const reduced=useReducedMotion();
  const x=useMotionValue(0),y=useMotionValue(0);
  const rotateX=useSpring(x,{stiffness:90,damping:24}),rotateY=useSpring(y,{stiffness:90,damping:24});
  const [engaged,setEngaged]=useState(false),[focused,setFocused]=useState(false),[visible,setVisible]=useState(true);
  const moving=enabled&&!reduced&&inView&&visible;
  const reset=()=>{x.set(0);y.set(0);setEngaged(false);};
  useEffect(()=>{
    const change=()=>setVisible(!document.hidden);
    change();document.addEventListener('visibilitychange',change);
    return()=>document.removeEventListener('visibilitychange',change);
  },[]);
  useEffect(()=>{if(!moving){x.set(0);y.set(0);setEngaged(false);}},[moving,x,y]);
  return <div ref={ref} className={'rb-depth '+className+(moving?' is-moving':'')+(engaged?' is-engaged':'')+(focused?' is-focused':'')}
    onPointerMove={event=>{
      if(!moving||focused||event.pointerType!=='mouse'||!window.matchMedia('(hover: hover) and (pointer: fine)').matches)return;
      const box=event.currentTarget.getBoundingClientRect();
      x.set(Math.max(-1,Math.min(1,(event.clientY-box.top)/box.height*2-1))*-2.5);
      y.set(Math.max(-1,Math.min(1,(event.clientX-box.left)/box.width*2-1))*3.5);
      setEngaged(true);
    }} onPointerLeave={reset} onPointerCancel={reset}
    onFocusCapture={()=>{setFocused(true);reset();}}
    onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setFocused(false);}}>
    <div className="rb-depth-float"><motion.div className="rb-depth-tilt" style={moving?{rotateX,rotateY,transformPerspective:1500}:{}}>{children}</motion.div></div>
  </div>;
}

export function RebitesProgress({running,seconds}:{running:boolean;seconds:number}){
  return <motion.span key={String(running)} className="rb-tab-progress" aria-hidden="true" initial={{scaleX:0}} animate={{scaleX:running?1:0}} transition={{duration:running?seconds:0,ease:'linear'}}/>;
}

export function RebitesMotionToggle({paused,onToggle}:{paused:boolean;onToggle:()=>void}){
  const reduced=useReducedMotion();
  return <button type="button" className="rb-motion-toggle" onClick={onToggle} disabled={reduced} aria-pressed={paused||reduced}>
    {paused||reduced?<Play size={14}/>:<Pause size={14}/>}{reduced?tr('Movimento ridotto'):paused?tr('Riattiva animazioni'):tr('Pausa animazioni')}
  </button>;
}
