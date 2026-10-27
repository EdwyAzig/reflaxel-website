// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { useEffect, useRef, cloneElement, isValidElement, type ReactNode } from 'react';
import { X, Plus } from 'lucide-react';
export function Dialog({title,children,close}:{title:string;children:ReactNode;close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);useEffect(()=>{ref.current?.showModal();},[]);
 return <dialog ref={ref} className="rm-dialog" aria-labelledby="rm-dialog-title" onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget)close();}}><header><div><small>{tr("RE: FLAXEL WORKSPACE")}</small><h2 id="rm-dialog-title">{title}</h2></div><button type="button" className="rm-icon" onClick={close} aria-label={tr("Chiudi finestra")}><X size={20}/></button></header>{children}</dialog>;
}
export function Field({label,children,wide=false}:{label:string;children:ReactNode;wide?:boolean}){return <label className={'rm-field '+(wide?'rm-wide':'')}><span>{label}</span>{isValidElement<{'aria-label'?:string}>(children)?cloneElement(children,{'aria-label':label}):children}</label>;}
export function Empty({title,text,action,label}:{title:string;text?:string;action?:()=>void;label?:string}){return <div className="rm-empty"><span>↗</span><h3>{title}</h3>{text&&<p>{text}</p>}{action&&<button className="rm-btn rm-primary" onClick={action}><Plus size={15}/>{label??tr("Aggiungi")}</button>}</div>;}
export function Badge({children,tone='blue'}:{children:ReactNode;tone?:string}){return <span className={'rm-badge rm-badge-'+tone}>{children}</span>;}
export function Card({title,children,action}:{title:string;children:ReactNode;action?:ReactNode}){return <section className="rm-card"><div className="rm-card-heading"><h2>{title}</h2>{action}</div>{children}</section>;}
export function Table({head,children}:{head:string[];children:ReactNode}){return <div className="rm-table-scroll"><table className="rm-table"><thead><tr>{head.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;}
