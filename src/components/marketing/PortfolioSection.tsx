// i18n: explicit source copy
import { translate as tr, localizeHref } from '@/i18n/core';
import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { projects } from '@/data/projects';
import { useReducedMotion } from '@/hooks/useReducedMotion';
function ProjectCard({project,index}:{project:typeof projects[number];index:number}){
 const ref=useRef<HTMLAnchorElement>(null);const reduced=useReducedMotion();
 const {scrollYProgress}=useScroll({target:ref,offset:['start end','end start']});const y=useTransform(scrollYProgress,[0,1],[-16,16]);
 return <motion.a ref={ref} href={localizeHref(project.url)} target="_blank" rel="noopener noreferrer" className={`rf-project-card rf-project-${project.className}`} data-cursor="VISITA ↗" initial={reduced?false:{opacity:0,y:55}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.12}} transition={{duration:.85,delay:index%2*.1,ease:[.16,1,.3,1]}}>
 <div className="rf-project-real-cover"><div className="rf-project-browser"><span>0{index+1} / {project.category}</span><ArrowUpRight size={18}/></div><div className="rf-project-image-clip"><motion.img src={project.image} alt={(tr("Schermata del sito ") + (project.name) + tr(""))} width={1256} height={710} loading="lazy" decoding="async" style={reduced?{}:{y}}/></div><span className="rf-project-open">{tr("Apri il progetto")} <ArrowUpRight size={17}/></span></div>
 <div className="rf-project-info"><div><h3>{project.name}</h3><span>{project.sector}</span></div><ArrowUpRight size={21}/><p>{project.description}</p></div></motion.a>;
}
export function PortfolioSection({compact=false}:{compact?:boolean}){
 return <section className={`rf-portfolio rf-portfolio-real ${compact?'rf-portfolio-compact':''}`} id="progetti"><div className="rf-wrap"><div className="rf-section-heading"><div><p className="rf-eyebrow">{tr("QUI LE IDEE SONO GIÀ DIVENTATE REALI.")}</p><h2>{tr("Non te lo raccontiamo.")}<br/><em>{tr("Te lo facciamo vedere.")}</em></h2></div><p>{tr("Sei attività, sei caratteri diversi.")}<br/>{tr("Siti e piattaforme costruiti intorno a chi li usa.")}</p></div><div className="rf-project-grid">{projects.map((project,i)=><ProjectCard key={project.name} project={project} index={i}/>)}</div></div></section>;
}
