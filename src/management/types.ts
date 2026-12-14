import type { BusinessDetails } from '@/services/businessDetails';

export type Program='referral'|'affiliate'|'solution'|'supplier';
export type SaleStatus='quote'|'active'|'completed'|'cancelled';
export type ProjectStage='brief'|'design'|'development'|'review'|'delivered';
export interface RebitesAccount{userId:string;email:string;createdAt:string}
export interface Client{id:string;name:string;email:string;phone:string;website:string;notes:string;createdAt:string;origin:'manual'|'portfolio'|'lead';rebitesAccount?:RebitesAccount;rebitesRequested?:boolean;business?:BusinessDetails}
export interface Lead{id:string;fingerprint:string;name:string;company:string;email:string;phone:string;message:string;service:string;program:string;summary:string;createdAt:string;status:'new'|'qualified'|'converted'|'archived';clientId?:string;business?:BusinessDetails}
export interface Sale{id:string;clientId:string;serviceId:string;title:string;setupCents:number;monthlyCents:number;minimumMonths:number;startDate:string;status:SaleStatus;promo:boolean;createdAt:string}
export interface Project{id:string;saleId:string;clientId:string;name:string;stage:ProjectStage;dueDate:string;clientNote:string;internalNote:string}
export interface Partner{id:string;clientId:string;program:Program;rateBps:number;agreement:string;active:boolean}
export interface Referral{id:string;partnerId:string;clientId:string;saleId:string;date:string;validated:boolean;rateBps:number}
export interface Receipt{id:string;saleId:string;amountCents:number;date:string;kind:'setup'|'recurring';period:string;refundOf?:string}
export interface Commission{id:string;partnerId:string;referralId:string;receiptId:string;amountCents:number;dueDate:string}
export interface Settlement{id:string;partnerId:string;amountCents:number;date:string;note:string}
export interface Credit{id:string;clientId:string;referralId:string;amountCents:number;kind:'grant'|'use'|'reversal';date:string;note:string}
export interface Ticket{id:string;clientId:string;subject:string;body:string;status:'open'|'progress'|'closed';reply:string;createdAt:string}
export interface Material{id:string;clientId:string;name:string;mime:string;src:string;createdAt:string}
export interface Workspace{version:1;revision:number;updatedAt:string;clients:Client[];leads:Lead[];sales:Sale[];projects:Project[];partners:Partner[];referrals:Referral[];receipts:Receipt[];commissions:Commission[];settlements:Settlement[];credits:Credit[];tickets:Ticket[];materials:Material[]}
export interface Service{id:string;name:string;category:string;setupCents:number;monthlyCents:number;minimumMonths:number;scope:string;promo?:boolean}
