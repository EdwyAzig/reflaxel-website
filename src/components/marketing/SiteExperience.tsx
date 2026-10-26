import { useEffect, useState } from 'react';
import { motion, useMotionValue, useScroll, useSpring } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { useReducedMotion } from '@/hooks/useReducedMotion';
export function SiteExperience() {
  const {pathname}=useLocation(); const reduced=useReducedMotion();
  const {scrollYProgress}=useScroll(); const progress=useSpring(scrollYProgress,{stiffness:120,damping:30});
  const cursorX=useMotionValue(-200),cursorY=useMotionValue(-200);
  const smoothX=useSpring(cursorX,{stiffness:180,damping:22}),smoothY=useSpring(cursorY,{stiffness:180,damping:22});
  const [cursor,setCursor]=useState('');
  useEffect(()=>{
    if(reduced)return;
    const reveal=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('rf-visible');reveal.unobserve(entry.target);}}),{threshold:.08,rootMargin:'0px 0px -25px 0px'});
    const tracked=new Set<HTMLElement>();
    const collect=()=>document.querySelectorAll('.rf-site .rf-section-heading h2:not([data-rf-reveal]),.rf-site .rf-three-columns article:not([data-rf-reveal]),.rf-site .rf-next-links a:not([data-rf-reveal]),.rf-site .rf-idea-example h2:not([data-rf-reveal]),.rf-site .rf-idea-lab-heading>*:not([data-rf-reveal]),.rf-site .rf-idea-lab-shell:not([data-rf-reveal]),.rf-site .rf-idea-lab-note:not([data-rf-reveal]),.rf-site .rf-idea-thesis-grid>*:not([data-rf-reveal]),.rf-site .rf-blueprint-grid article:not([data-rf-reveal]),.rf-site .rf-vespa-heading>*:not([data-rf-reveal]),.rf-site .rf-vespa-photo:not([data-rf-reveal]),.rf-site .rf-vespa-stage:not([data-rf-reveal]),.rf-site .rf-vespa-flow article:not([data-rf-reveal]),.rf-site .rf-vespa-backstage:not([data-rf-reveal]),.rf-site .rf-vyra-case>*:not([data-rf-reveal]),.rf-site .rf-start-small-grid>*:not([data-rf-reveal])').forEach((node,i)=>{tracked.add(node as HTMLElement);(node as HTMLElement).dataset.rfReveal='';(node as HTMLElement).style.setProperty('--reveal-delay',`${i%4*85}ms`);reveal.observe(node);});
    collect();const changes=new MutationObserver(collect);changes.observe(document.getElementById('main-content')??document.body,{childList:true,subtree:true});
    return()=>{reveal.disconnect();changes.disconnect();tracked.forEach(node=>{delete node.dataset.rfReveal;node.style.removeProperty("--reveal-delay");node.classList.remove("rf-visible");});};
  },[pathname,reduced]);
  useEffect(()=>{
    if(reduced || !window.matchMedia('(pointer:fine)').matches)return;
    const move=(event:PointerEvent)=>{
      cursorX.set(event.clientX-43);cursorY.set(event.clientY-43);
      const target=(event.target as Element).closest<HTMLElement>('[data-cursor]');
      setCursor(target?.dataset.cursor??'');
      const button=(event.target as Element).closest<HTMLElement>('.rf-button');
      if(button){const box=button.getBoundingClientRect();button.style.setProperty('--magnet-x',`${(event.clientX-box.left-box.width/2)*.07}px`);button.style.setProperty('--magnet-y',`${(event.clientY-box.top-box.height/2)*.1}px`);}
    };
    const out=(event:PointerEvent)=>{const button=(event.target as Element).closest<HTMLElement>('.rf-button');if(button){button.style.setProperty('--magnet-x','0px');button.style.setProperty('--magnet-y','0px');}};
    const leave=()=>setCursor('');
    document.addEventListener('pointermove',move,{passive:true});document.addEventListener('pointerout',out,{passive:true});document.addEventListener('pointerleave',leave);
    return()=>{document.removeEventListener('pointermove',move);document.removeEventListener('pointerout',out);document.removeEventListener('pointerleave',leave);};
  },[reduced,cursorX,cursorY]);
  return <><motion.div className="rf-reading-progress" style={{scaleX:reduced?scrollYProgress:progress}} aria-hidden="true"/>{!reduced&&<motion.div className="rf-project-cursor" aria-hidden="true" animate={{opacity:cursor?1:0,scale:cursor?1:.6}} style={{x:smoothX,y:smoothY}}>{cursor}</motion.div>}</>;
}
